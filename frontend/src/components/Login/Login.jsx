import { useEffect, useState } from "react";
import { toUser, isEmail, policyRules, DEFAULT_SECURITY } from "../../data/auth.js";
import { login, resetPasswordByEmail } from "../../api/authApi.js";
import { getSecurity } from "../../api/settingsApi.js";
import "./Login.css";

export default function Login({ onLogin, notice }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Forgot password
  const [view, setView] = useState("login"); // "login" | "forgot"
  const [newPw, setNewPw] = useState("");
  const [again, setAgain] = useState("");
  const [done, setDone] = useState("");

  // Password rules (min length etc.) come from the database settings table
  const [sec, setSec] = useState(DEFAULT_SECURITY);
  useEffect(() => {
    getSecurity()
      .then(setSec)
      .catch(() => {}); // server down: keep the defaults
  }, []);

  const rules = policyRules(newPw, sec);

  const openForgot = () => {
    setError("");
    setDone("");
    setNewPw("");
    setAgain("");
    setPassword("");
    setView("forgot");
  };

  const backToLogin = () => {
    setError("");
    setNewPw("");
    setAgain("");
    setView("login");
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!email.trim() || !newPw || !again) return setError("Please fill in all the fields.");
    if (!isEmail(email)) return setError("Please enter a valid email address (you@gmail.com).");
    if (rules.some((r) => !r.ok)) return setError("The new password does not meet the rules below.");
    if (newPw !== again) return setError("The passwords do not match.");

    setBusy(true);
    const res = await resetPasswordByEmail(email, newPw);
    setBusy(false);
    if (!res.ok) return setError(res.error);

    setDone("Password changed successfully. Please log in with your new password.");
    setError("");
    setNewPw("");
    setAgain("");
    setView("login");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!email.trim() || !password) return setError("Please enter both your email and password.");
    if (!isEmail(email)) return setError("Please enter a valid email address.");

    setBusy(true);
    const res = await login(email, password);
    setBusy(false);

    if (res.ok) {
      setError("");
      onLogin(toUser(res.account));
    } else if (res.locked) {
      setError(`Too many failed attempts. Please try again after ${res.wait} minute(s).`);
    } else if (res.offline) {
      setError(res.error); // backend not running
    } else {
      setError("Incorrect email or password.");
    }
  };

  /* ---------- Forgot password ---------- */
  if (view === "forgot") {
    return (
      <div className="login-page">
        <form key="forgot" className="login-card" onSubmit={handleReset} noValidate>
          <div className="login-logo">
            <img src="https://res.cloudinary.com/dcuq2c2d/image/upload/f_auto/q_auto/pharmay_loggin_page.png" alt="Smart Pharmacy" />
          </div>

          <h1>Forgot Password</h1>
          <p className="login-sub">Enter your email and choose a new password</p>

          <label>Email</label>
          <input
            type="email"
            placeholder="Enter your Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
            autoComplete="email"
          />

          <label>New Password</label>
          <input
            type={showPw ? "text" : "password"}
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            autoComplete="new-password"
          />

          {newPw && (
            <ul className="login-rules">
              {rules.map((r) => (
                <li key={r.label} className={r.ok ? "ok" : ""}>
                  {r.ok ? "✓" : "○"} {r.label}
                </li>
              ))}
            </ul>
          )}

          <label>Repeat Password</label>
          <input
            type={showPw ? "text" : "password"}
            value={again}
            onChange={(e) => setAgain(e.target.value)}
            autoComplete="new-password"
          />

          <label className="login-check">
            <input type="checkbox" checked={showPw} onChange={(e) => setShowPw(e.target.checked)} /> Show password
          </label>

          {error && <div className="login-error">{error}</div>}

          <button type="submit" disabled={busy}>
            {busy ? "Saving..." : "Set New Password"}
          </button>
          <button type="button" className="login-link" onClick={backToLogin}>
            ← Back to login
          </button>
        </form>
      </div>
    );
  }

  /* ---------- Login ---------- */
  return (
    <div className="login-page">
      <form key="login" className="login-card" onSubmit={handleSubmit} noValidate>
        <div className="login-logo">
          <img src="https://res.cloudinary.com/dcuq2c2d/image/upload/f_auto/q_auto/pharmay_loggin_page.png" alt="Smart Pharmacy" />
        </div>

        <h1>Smart Pharmacy</h1>
        <p className="login-sub">Inventory System</p>

        {notice && <div className="login-notice">{notice}</div>}
        {done && <div className="login-success">{done}</div>}

        <label>Email</label>
        <input
          type="email"
          placeholder="Enter your Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
          autoComplete="email"
        />

        <label>Password</label>
        <input
          type={showPw ? "text" : "password"}
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />

        <label className="login-check">
          <input type="checkbox" checked={showPw} onChange={(e) => setShowPw(e.target.checked)} /> Show password
        </label>

        {error && <div className="login-error">{error}</div>}

        <button type="submit" disabled={busy}>
          {busy ? "Checking..." : "Login"}
        </button>

        <button type="button" className="login-link" onClick={openForgot}>
          Forgot password?
        </button>
      </form>
    </div>
  );
}