// =====================================================================
// api/salesApi.js  -  bills (used by Billing, Dashboard and Reports)
// =====================================================================
import { get, post } from "./client.js";

export const fetchSales = () => get("/sales");

// payload = { customer, items: [{ id, qty }] }
// The server answers with the finished bill (bill number, prices, GST, total).
export const createBill = (payload) => post("/sales", payload);
