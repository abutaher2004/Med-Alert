// =====================================================================
// api/medicineApi.js  -  Inventory calls.
// The medicine objects have exactly the same fields the React app always
// used: { id, name, category, company, batch, mfg, expiry, buy, sell, qty, rack }
// =====================================================================
import { get, post, put, del } from "./client.js";

export const fetchMedicines = () => get("/medicines");
export const addMedicine = (m) => post("/medicines", m);
export const updateMedicine = (id, m) => put(`/medicines/${encodeURIComponent(id)}`, m);
export const deleteMedicine = (id) => del(`/medicines/${encodeURIComponent(id)}`);
export const restoreMedicine = (id) => post(`/medicines/${encodeURIComponent(id)}/restore`);
