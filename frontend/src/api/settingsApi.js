// =====================================================================
// api/settingsApi.js  -  security options + shop rules (GST, low stock ...)
// =====================================================================
import { get, put } from "./client.js";

export const getSecurity = () => get("/settings/security");
export const saveSecurity = (patch) => put("/settings/security", patch);
export const getShopRules = () => get("/settings/shop");
