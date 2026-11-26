import { useEffect, useMemo, useState } from "react";
import { THEME_COLORS, loadTheme, saveTheme } from "../../data/theme.js";
// Pure helpers (password rules, strength meter) stay in data/auth.js ...
import { policyRules, passwordStrength, toUser, DEFAULT_SECURITY } from "../../data/auth.js";
// ... everything that used localStorage now calls the backend (src/api/)
import { saveProfile, changePassword } from "../../api/authApi.js";
import { getSecurity, saveSecurity } from "../../api/settingsApi.js";
import { getLoginHistory, clearLoginHistory, getAudit, clearAudit, logAudit } from "../../api/securityApi.js";
import "./Settings.css";

const fmtTime = (iso) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/* ---------- chhoto switch ---------- */
function Toggle({ checked, onChange, label, desc }) {
  return (
    <label className="opt-row">
      <div>
        <div className="opt-label">{label}</div>
        {desc && <div className="opt-desc">{desc}</div>}
      </div>
      <span className="switch">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="slider" />
      </span>
    </label>
  );
}

/* ================= 1. Appearance ================= */
function Appearance({ actor, toast }) {
  const [theme, setTheme] = useState(loadTheme);

  const update = (patch, message) => {
    const next = { ...theme, ...patch };
    setTheme(next);
    saveTheme(next);
    logAudit(actor, "Theme changed", message);
    toast("🎨 " + message);
  };

  return (
    <>
      <section className="set-card">
        <h3>Dark Mode / Light Mode</h3>
        <p className="set-desc">Changes the background and text color of the whole app.</p>
        <div className="mode-grid">
          {[
            ["dark", "🌙 Dark Mode"],
            ["light", "☀️ Light Mode"],
          ].map(([mode, label]) => (
            <button
              key={mode}
              className={`mode-tile ${theme.mode === mode ? "on" : ""}`}
              onClick={() => update({ mode }, `${label} enabled`)}
            >
              <div className={`mode-preview ${mode}`}>
                <i className="mp-side" />
                <div className="mp-main">
                  <i className="mp-bar" />
                  <i className="mp-box" />
                  <i className="mp-box" />
                </div>
              </div>
              <span>
                {label}
                {theme.mode === mode && <b className="tick">✓</b>}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="set-card">
        <h3>Theme Color</h3>
        <p className="set-desc">Color of buttons, sidebar and highlights. Works in both Dark and Light mode.</p>
        <div className="swatches">
          {Object.entries(THEME_COLORS).map(([key, c]) => (
            <button
              key={key}
              className={`swatch ${theme.color === key ? "on" : ""}`}
              onClick={() => update({ color: key }, `Theme color: ${c.label}`)}
              title={c.label}
            >
              <span className="dot-lg" style={{ background: `linear-gradient(135deg, ${c.accent}, ${c.accent2})` }}>
                {theme.color === key && "✓"}
              </span>
              {c.label}
            </button>
          ))}
        </div>
        <div className="sample-row">
          <button className="sample-btn">Sample Button</button>
          <span className="sample-tag">Active menu</span>
        </div>
      </section>
    </>
  );
}

/* ================= 2. Account ================= */
function Profile({ user, onUserUpdate, toast }) {
  // `user` already carries fullName / email / phone (see toUser in data/auth.js)
  const [form, setForm] = useState({
    fullName: user.fullName || "",
    email: user.email || "",
    phone: user.phone || "",
  });
  const [error, setError] = useState("");

  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) return setError("Name is required.");
    if (!form.email.trim()) return setError("Email is required. Email is needed for login.");
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError("Email is not valid.");
    if (form.phone.trim() && !/^[0-9+\-\s]{7,16}$/.test(form.phone.trim())) return setError("Phone number is not valid.");

    const res = await saveProfile({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    });
    if (!res.ok) return setError(res.error); // e.g. email already used
    onUserUpdate(toUser(res.account)); // Sidebar ar Dashboard er nam bodle jabe
    // (the "Profile updated" audit line is written by the server)
    setError("");
    toast("✅ Profile saved!");
  };

  return (
    <section className="set-card">
      <h3>Admin Profile</h3>
      <p className="set-desc">Your name, email and phone. You log in with your email. Your name is shown in the Sidebar and Dashboard.</p>

      <form onSubmit={submit}>
        <div className="avatar-row">
          <div className="avatar">{(form.fullName.trim()[0] || "A").toUpperCase()}</div>
          <div>
            <div className="av-name">{form.fullName || "—"}</div>
            <span className="role-badge">{user.role}</span>
          </div>
        </div>

        <div className="set-grid">
          <div className="fld">
            <label>Username (for identification only, not used to log in)</label>
            <input value={user.username || ""} readOnly className="locked" />
          </div>
          <div className="fld">
            <label>Role</label>
            <input value={user.role} readOnly className="locked" />
          </div>
          <div className="fld">
            <label>
              Full Name <span className="req">*</span>
            </label>
            <input value={form.fullName} onChange={(e) => change("fullName", e.target.value)} />
          </div>
          <div className="fld">
            <label>
              Email (used for login) <span className="req">*</span>
            </label>
            <input type="email" placeholder="you@example.com" value={form.email} onChange={(e) => change("email", e.target.value)} />
          </div>
          <div className="fld">
            <label>Phone</label>
            <input placeholder="+8801XXXXXXXXX" value={form.phone} onChange={(e) => change("phone", e.target.value)} />
          </div>
        </div>

        {error && <div className="set-error">{error}</div>}
        <button type="submit" className="btn-primary">
          Save Profile
        </button>
      </form>
    </section>
  );
}

const STRENGTH = ["", "Weak", "Fair", "Good", "Strong"];

function ChangePassword({ toast }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Password rules come from the database (settings table)
  const [sec, setSec] = useState(DEFAULT_SECURITY);
  useEffect(() => {
    getSecurity()
      .then(setSec)
      .catch(() => {});
  }, []);
  const rules = useMemo(() => policyRules(next, sec), [next, sec]);
  const strength = passwordStrength(next);

  const submit = async (e) => {
    e.preventDefault();
    if (!cur || !next || !again) return setError("Please fill in all fields.");
    if (rules.some((r) => !r.ok)) return setError("New password does not meet the rules.");
    if (next !== again) return setError("New passwords do not match.");
    if (next === cur) return setError("New password must be different from the current one.");

    setBusy(true);
    const res = await changePassword(cur, next); // the server knows who you are from your token
    setBusy(false);
    if (!res.ok) return setError(res.error);

    // (the "Password changed" audit line is written by the server)
    setCur("");
    setNext("");
    setAgain("");
    setError("");
    toast("🔒 Password changed!");
  };

  const type = show ? "text" : "password";

  return (
    <section className="set-card">
      <h3>Change Password</h3>
      <p className="set-desc">The new password will work from your next login.</p>

      <form onSubmit={submit}>
        <div className="set-grid one">
          <div className="fld">
            <label>Current Password</label>
            <input type={type} value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
          </div>
          <div className="fld">
            <label>New Password</label>
            <input type={type} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
          </div>

          {next && (
            <div className="strength">
              <div className="meter">
                {[1, 2, 3, 4].map((i) => (
                  <i key={i} className={i <= strength ? `on s${strength}` : ""} />
                ))}
              </div>
              <span className={`s-label s${strength}`}>{STRENGTH[strength]}</span>
            </div>
          )}

          <ul className="rules">
            {rules.map((r) => (
              <li key={r.label} className={r.ok ? "ok" : ""}>
                {r.ok ? "✓" : "○"} {r.label}
              </li>
            ))}
          </ul>

          <div className="fld">
            <label>Confirm New Password</label>
            <input type={type} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" />
          </div>
        </div>

        <label className="show-pw">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password
        </label>

        {error && <div className="set-error">{error}</div>}
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Saving..." : "Update Password"}
        </button>
      </form>
    </section>
  );
}

/* ================= 3. Security & Privacy ================= */
function LoginHistory({ toast }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    getLoginHistory()
      .then(setList)
      .catch(() => {});
  }, []);
  const failed = list.filter((l) => !l.success).length;
  const last = list.find((l) => l.success);

  const clear = async () => {
    await clearLoginHistory(); // the server also writes the audit line
    setList([]);
    toast("🗑 Login history cleared.");
  };

  return (
    <section className="set-card">
      <div className="card-head">
        <div>
          <h3>Login History</h3>
          <p className="set-desc">Times when login succeeded or a wrong password was entered in this browser.</p>
        </div>
        <button className="btn-ghost" onClick={clear} disabled={!list.length}>
          Clear
        </button>
      </div>

      <div className="mini-stats">
        <div>
          <b>{list.length}</b>
          <span>Total attempt</span>
        </div>
        <div>
          <b className="neg">{failed}</b>
          <span>Failed</span>
        </div>
        <div>
          <b>{last ? fmtTime(last.time) : "—"}</b>
          <span>Last successful login</span>
        </div>
      </div>

      <div className="set-table">
        <table>
          <thead>
            <tr>
              <th>Date &amp; Time</th>
              <th>Username</th>
              <th>Device</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.map((l) => (
              <tr key={l.id}>
                <td>{fmtTime(l.time)}</td>
                <td>{l.username}</td>
                <td>{l.device}</td>
                <td>
                  <span className={`pill ${l.success ? "good" : "bad"}`}>{l.success ? "Success" : "Failed"}</span>
                </td>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <td colSpan={4} className="empty">
                  No login history.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const TIMEOUTS = [
  [0, "Off", "Never auto logout"],
  [5, "5 minute", "Very secure"],
  [15, "15 minute", "Good for a shop"],
  [30, "30 minute", "Default"],
  [60, "1 hour", "Long duration"],
];

function SessionTimeout({ actor, toast, onSecurityChange }) {
  const [value, setValue] = useState(DEFAULT_SECURITY.sessionTimeout);
  useEffect(() => {
    getSecurity()
      .then((s) => setValue(s.sessionTimeout))
      .catch(() => {});
  }, []);

  const pick = async (m) => {
    setValue(m);
    await saveSecurity({ sessionTimeout: m }); // save in the database first ...
    onSecurityChange(); // ... then tell App.jsx to restart its timer with the new value
    logAudit(actor, "Session timeout changed", m ? `${m} minute` : "Off");
    toast(m ? `⏱ Auto logout after ${m} minutes of inactivity.` : "⏱ Auto logout turned off.");
  };

  return (
    <section className="set-card">
      <h3>Session Timeout</h3>
      <p className="set-desc">If there is no activity (mouse, keyboard), you will be logged out automatically after this time. Keeps things safe if the computer is left open in the shop.</p>
      <div className="radio-list">
        {TIMEOUTS.map(([m, label, desc]) => (
          <button key={m} className={`radio-item ${value === m ? "on" : ""}`} onClick={() => pick(m)}>
            <span className="radio-dot" />
            <span>
              <b>{label}</b>
              <small>{desc}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function PasswordSecurity({ actor, toast }) {
  const [sec, setSec] = useState(DEFAULT_SECURITY);
  useEffect(() => {
    getSecurity()
      .then(setSec)
      .catch(() => {});
  }, []);

  const set = (patch, message) => {
    const next = { ...sec, ...patch };
    setSec(next);
    saveSecurity(patch).catch(() => {});
    logAudit(actor, "Password security changed", message);
    toast("🔐 " + message);
  };

  return (
    <>
      <section className="set-card">
        <h3>Password Rules</h3>
        <p className="set-desc">These rules must be followed when setting a new password.</p>

        <div className="opt-row">
          <div>
            <div className="opt-label">Minimum length</div>
            <div className="opt-desc">How many characters the password must have</div>
          </div>
          <select value={sec.minLength} onChange={(e) => set({ minLength: Number(e.target.value) }, `Minimum length: ${e.target.value}`)}>
            {[6, 8, 10, 12].map((n) => (
              <option key={n} value={n}>
                {n} characters
              </option>
            ))}
          </select>
        </div>
        <Toggle
          label="Number required"
          desc="At least one 0-9"
          checked={sec.requireNumber}
          onChange={(v) => set({ requireNumber: v }, `Number required: ${v ? "On" : "Off"}`)}
        />
        <Toggle
          label="Uppercase letter required"
          desc="At least one A-Z"
          checked={sec.requireUpper}
          onChange={(v) => set({ requireUpper: v }, `Uppercase letter required: ${v ? "On" : "Off"}`)}
        />
        <Toggle
          label="Symbol required"
          desc="At least one of @ # ! etc."
          checked={sec.requireSymbol}
          onChange={(v) => set({ requireSymbol: v }, `Symbol required: ${v ? "On" : "Off"}`)}
        />
      </section>

      <section className="set-card">
        <h3>Login Protection</h3>
        <p className="set-desc">Login is blocked for a while after too many wrong passwords.</p>

        <div className="opt-row">
          <div>
            <div className="opt-label">Max failed attempts</div>
            <div className="opt-desc">Locked after this many failed attempts</div>
          </div>
          <select value={sec.maxAttempts} onChange={(e) => set({ maxAttempts: Number(e.target.value) }, `Max failed attempts: ${e.target.value}`)}>
            {[3, 5, 10].map((n) => (
              <option key={n} value={n}>
                {n} attempts
              </option>
            ))}
          </select>
        </div>
        <div className="opt-row">
          <div>
            <div className="opt-label">Lock duration</div>
            <div className="opt-desc">How many minutes login is blocked once locked</div>
          </div>
          <select value={sec.lockMinutes} onChange={(e) => set({ lockMinutes: Number(e.target.value) }, `Lock duration: ${e.target.value} minute`)}>
            {[1, 5, 15, 30].map((n) => (
              <option key={n} value={n}>
                {n} minute
              </option>
            ))}
          </select>
        </div>
      </section>
    </>
  );
}

function AuditLog({ toast }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    getAudit()
      .then(setList)
      .catch(() => {});
  }, []);
  const [q, setQ] = useState("");
  const [sure, setSure] = useState(false);

  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(false), 3500);
    return () => clearTimeout(t);
  }, [sure]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? list.filter((a) => [a.user, a.action, a.detail].some((v) => String(v).toLowerCase().includes(s))) : list;
  }, [list, q]);

  const clear = async () => {
    if (!sure) return setSure(true);
    await clearAudit(); // the server writes the "Audit log cleared" line itself
    setList(await getAudit());
    setSure(false);
    toast("🗑 Audit log cleared.");
  };

  return (
    <section className="set-card">
      <div className="card-head">
        <div>
          <h3>Audit Log</h3>
          <p className="set-desc">Who did what and when: medicine add / edit / delete, bill, login, settings.</p>
        </div>
        <button className={`btn-ghost ${sure ? "danger" : ""}`} onClick={clear} disabled={!list.length}>
          {sure ? "Sure? Click again" : "Clear"}
        </button>
      </div>

      <input className="audit-search" placeholder="🔍 Search user, action..." value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="set-table tall">
        <table>
          <thead>
            <tr>
              <th>Date &amp; Time</th>
              <th>User</th>
              <th>Action</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td>{fmtTime(a.time)}</td>
                <td>{a.user}</td>
                <td>
                  <span className="pill info">{a.action}</span>
                </td>
                <td>{a.detail || "—"}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={4} className="empty">
                  {list.length ? "Nothing found." : "No activity recorded yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const SEC_TABS = [
  ["history", "Login History"],
  ["timeout", "Session Timeout"],
  ["password", "Password Security"],
  ["audit", "Audit Log"],
];

export function Security(props) {
  const [sub, setSub] = useState("history");
  return (
    <>
      <div className="sub-tabs">
        {SEC_TABS.map(([k, l]) => (
          <button key={k} className={sub === k ? "on" : ""} onClick={() => setSub(k)}>
            {l}
          </button>
        ))}
      </div>
      {sub === "history" && <LoginHistory {...props} />}
      {sub === "timeout" && <SessionTimeout {...props} />}
      {sub === "password" && <PasswordSecurity {...props} />}
      {sub === "audit" && <AuditLog {...props} />}
    </>
  );
}

/* ================= Settings page ================= */
const SECTIONS = [
  ["appearance", "🎨", "Appearance", "Dark / Light, Theme color"],
  ["account", "👤", "Account", "Profile, Password"],
  ["security", "🔒", "Security & Privacy", "Login History, Session Timeout, Password, Audit Log"],
];

export default function Settings({ user, onUserUpdate, onSecurityChange }) {
  const [section, setSection] = useState("appearance");
  const [message, setMessage] = useState("");
  const actor = user.username;

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 2600);
    return () => clearTimeout(t);
  }, [message]);

  const common = { actor, toast: setMessage, onSecurityChange };

  return (
    <div className="settings">
      <h1>⚙ Settings</h1>

      <div className="settings-layout">
        <nav className="settings-nav">
          {SECTIONS.map(([k, icon, label, sub]) => (
            <button key={k} className={section === k ? "on" : ""} onClick={() => setSection(k)}>
              <span className="nav-ic">{icon}</span>
              <span>
                <b>{label}</b>
                <small>{sub}</small>
              </span>
            </button>
          ))}
        </nav>

        <div className="settings-body">
          {section === "appearance" && <Appearance {...common} />}
          {section === "account" && (
            <>
              <Profile user={user} onUserUpdate={onUserUpdate} {...common} />
              <ChangePassword {...common} />
            </>
          )}
          {section === "security" && <Security {...common} />}
        </div>
      </div>

      {message && <div className="set-toast">{message}</div>}
    </div>
  );
}