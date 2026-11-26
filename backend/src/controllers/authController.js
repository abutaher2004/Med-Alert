// =====================================================================
// controllers/authController.js  -  login, logout, "who am I", forgot password.
//
// A controller reads the request, calls models (SQL) and sends the reply.
// It contains NO SQL itself.
// =====================================================================
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";
import { describeDevice } from "../utils/device.js";
import { passwordProblems } from "../utils/passwordPolicy.js";
import { userModel } from "../models/userModel.js";
import { settingsModel } from "../models/settingsModel.js";
import { auditModel } from "../models/auditModel.js";
import { loginHistoryModel } from "../models/loginHistoryModel.js";

const isEmail = (v) => /^\S+@\S+\.\S+$/.test(String(v).trim());

// The user object we send to React (never includes the password hash!)
export const toAccount = (u) => ({
  username: u.username,
  fullName: u.full_name,
  email: u.email,
  phone: u.phone,
  role: u.role,
});

// ---------------------------------------------------------------------
// POST /api/auth/login   { email, password }
//   200 -> { token, account }
//   401 -> wrong email or password
//   423 -> too many wrong attempts, account locked: { locked: true, wait: minutes }
// ---------------------------------------------------------------------
export async function login(req, res) {
  const { email = "", password = "" } = req.body;
  const device = describeDevice(req.headers["user-agent"]);
  const sec = await settingsModel.getSecurity();
  const user = await userModel.findByEmail(String(email));

  // Is this account currently locked?
  if (user) {
    const wait = await userModel.lockMinutesLeft(user.user_id);
    if (wait > 0) throw new HttpError(423, "Account locked.", { locked: true, wait });
  }

  // bcrypt.compare checks the typed password against the stored hash
  const isActive = user?.is_active === 1 || user?.is_active === true;
  const good = Boolean(user) && isActive && (await bcrypt.compare(String(password), user.password_hash));

  if (!good) {
    await loginHistoryModel.add(email, false, device);
    if (user) {
      const justLocked = await userModel.addFailure(user.user_id, sec.maxAttempts, sec.lockMinutes);
      if (justLocked) throw new HttpError(423, "Account locked.", { locked: true, wait: sec.lockMinutes });
    }
    throw new HttpError(401, "Incorrect email or password.");
  }

  // Success
  await userModel.resetFailures(user.user_id);
  await loginHistoryModel.add(email, true, device);
  await auditModel.add(user.username, "Login", "");

  const token = jwt.sign({ uid: user.user_id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  res.json({ token, account: toAccount(user) });
}

// POST /api/auth/logout  (needs login) - the token is simply forgotten by the
// browser; we only write the audit line.
export async function logout(req, res) {
  await auditModel.add(req.user.username, "Logout", "");
  res.json({ ok: true });
}

// GET /api/auth/me  (needs login)
export async function me(req, res) {
  res.json({ account: toAccount(req.user) });
}

// ---------------------------------------------------------------------
// POST /api/auth/forgot-password   { email, newPassword }
// NOTE (same as the old React version): with no email service, anyone who
// knows an account's email can reset its password. Fine for a university
// demo, NOT for a real shop. A real version would email a reset link.
// ---------------------------------------------------------------------
export async function forgotPassword(req, res) {
  const { email = "", newPassword = "" } = req.body;
  if (!isEmail(email)) throw new HttpError(400, "Please enter a valid email address.");

  const sec = await settingsModel.getSecurity();
  const problems = passwordProblems(String(newPassword), sec);
  if (problems.length) throw new HttpError(400, `The new password needs: ${problems.join(", ")}.`);

  const user = await userModel.findByEmail(email);
  if (!user) throw new HttpError(404, "No account found with this email.");
  if (!user.is_active) throw new HttpError(403, "This account is disabled.");

  await userModel.setPassword(user.user_id, await bcrypt.hash(String(newPassword), 10));
  await auditModel.add(user.username, "Password reset", "Forgot password");
  res.json({ ok: true });
}
