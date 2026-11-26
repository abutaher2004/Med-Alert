// =====================================================================
// controllers/securityController.js  -  Settings > Security & Privacy
// (Login History tab and Audit Log tab)
// =====================================================================
import { HttpError } from "../utils/httpError.js";
import { auditModel } from "../models/auditModel.js";
import { loginHistoryModel } from "../models/loginHistoryModel.js";

// GET /api/security/login-history
export async function getLoginHistory(req, res) {
  res.json(await loginHistoryModel.list());
}

// DELETE /api/security/login-history
export async function clearLoginHistory(req, res) {
  await loginHistoryModel.clear();
  await auditModel.add(req.user.username, "Login history cleared", "");
  res.json({ ok: true });
}

// GET /api/security/audit
export async function getAudit(req, res) {
  res.json(await auditModel.list());
}

// POST /api/security/audit   { action, detail }
// For things only the browser knows about (theme change, session expired).
// The user name always comes from the login token, never from the request.
export async function addAudit(req, res) {
  const action = String(req.body.action ?? "").trim();
  if (!action) throw new HttpError(400, "Action is required.");
  await auditModel.add(req.user.username, action, String(req.body.detail ?? ""));
  res.status(201).json({ ok: true });
}

// DELETE /api/security/audit
export async function clearAudit(req, res) {
  await auditModel.clear();
  await auditModel.add(req.user.username, "Audit log cleared", "");
  res.json({ ok: true });
}
