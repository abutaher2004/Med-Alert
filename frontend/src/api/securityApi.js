// =====================================================================
// api/securityApi.js  -  Login History and Audit Log (Settings > Security)
// =====================================================================
import { get, post, del } from "./client.js";

export const getLoginHistory = () => get("/security/login-history");
export const clearLoginHistory = () => del("/security/login-history");

export const getAudit = () => get("/security/audit");
export const clearAudit = () => del("/security/audit");

// Same name + shape as the old logAudit(user, action, detail), but the user
// is now taken from the login token on the server. Fire-and-forget: if it
// fails we ignore it, because an audit line must never break the screen.
export const logAudit = (_user, action, detail = "") => {
  post("/security/audit", { action, detail }).catch(() => {});
};
