// =====================================================================
// controllers/settingsController.js  -  shop rules + security options
// =====================================================================
import { HttpError } from "../utils/httpError.js";
import { settingsModel } from "../models/settingsModel.js";

// GET /api/settings/security  (public: the login page needs the password
// rules for "Forgot password". It contains no secrets.)
export async function getSecurity(req, res) {
  res.json(await settingsModel.getSecurity());
}

// PUT /api/settings/security   (ADMIN only) e.g. { sessionTimeout: 15 }
export async function saveSecurity(req, res) {
  const p = req.body || {};
  const num = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

  // Only accept sensible values
  if ("sessionTimeout" in p && !num(p.sessionTimeout, 0, 1440)) throw new HttpError(400, "Invalid session timeout.");
  if ("minLength" in p && !num(p.minLength, 4, 64)) throw new HttpError(400, "Invalid minimum length.");
  if ("maxAttempts" in p && !num(p.maxAttempts, 1, 20)) throw new HttpError(400, "Invalid max attempts.");
  if ("lockMinutes" in p && !num(p.lockMinutes, 1, 1440)) throw new HttpError(400, "Invalid lock time.");

  res.json(await settingsModel.saveSecurity(p));
}

// GET /api/settings/shop   pharmacy name, GST %, low-stock limit ...
export async function getShop(req, res) {
  res.json(await settingsModel.getShop());
}
