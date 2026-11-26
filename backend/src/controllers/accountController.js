// =====================================================================
// controllers/accountController.js  -  Settings > Account
// (edit your profile, change your password)
// =====================================================================
import bcrypt from "bcryptjs";
import { HttpError } from "../utils/httpError.js";
import { passwordProblems } from "../utils/passwordPolicy.js";
import { userModel } from "../models/userModel.js";
import { settingsModel } from "../models/settingsModel.js";
import { auditModel } from "../models/auditModel.js";
import { toAccount } from "./authController.js";

// PUT /api/account/profile   { fullName, email, phone }
export async function updateProfile(req, res) {
  const fullName = String(req.body.fullName ?? "").trim();
  const email = String(req.body.email ?? "").trim();
  const phone = String(req.body.phone ?? "").trim();

  if (!fullName) throw new HttpError(400, "Name is required.");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Email is not valid.");
  if (phone && !/^[0-9+\-\s]{7,16}$/.test(phone)) throw new HttpError(400, "Phone number is not valid.");

  // Another account may already use this email (the column is UNIQUE)
  const other = await userModel.findByEmail(email);
  if (other && other.user_id !== req.user.user_id) throw new HttpError(409, "This email is already used by another account.");

  const updated = await userModel.updateProfile(req.user.user_id, { fullName, email, phone });
  await auditModel.add(req.user.username, "Profile updated", fullName);
  res.json({ account: toAccount(updated) });
}

// PUT /api/account/password   { current, next }
export async function changePassword(req, res) {
  const current = String(req.body.current ?? "");
  const next = String(req.body.next ?? "");

  if (!(await bcrypt.compare(current, req.user.password_hash))) throw new HttpError(400, "Current password is incorrect.");

  const problems = passwordProblems(next, await settingsModel.getSecurity());
  if (problems.length) throw new HttpError(400, `The new password needs: ${problems.join(", ")}.`);
  if (next === current) throw new HttpError(400, "The new password must be different from the old one.");

  await userModel.setPassword(req.user.user_id, await bcrypt.hash(next, 10));
  await auditModel.add(req.user.username, "Password changed", "");
  res.json({ ok: true });
}
