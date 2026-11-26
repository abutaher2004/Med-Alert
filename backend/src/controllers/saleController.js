// =====================================================================
// controllers/saleController.js  -  Billing page and the data for the
// Dashboard / Reports (they all read the same list of bills).
// =====================================================================
import { HttpError } from "../utils/httpError.js";
import { billModel } from "../models/billModel.js";
import { settingsModel } from "../models/settingsModel.js";
import { auditModel } from "../models/auditModel.js";

// GET /api/sales  -> every bill with its items
export async function list(req, res) {
  res.json(await billModel.listAll());
}

// POST /api/sales   { customer, items: [{ id: "MED003", qty: 2 }, ...] }
// The browser sends ONLY medicine IDs and quantities. Prices, GST, totals
// and the bill number are all decided here / in the database.
export async function create(req, res) {
  const { customer = "", items } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, "The cart is empty.");

  // Merge the same medicine appearing twice, and validate every line
  const merged = new Map();
  for (const it of items) {
    const id = String(it?.id ?? "").trim().toUpperCase();
    const qty = Number(it?.qty);
    if (!id || !Number.isInteger(qty) || qty < 1) throw new HttpError(400, "Each item needs an ID and a whole-number quantity of 1 or more.");
    merged.set(id, (merged.get(id) || 0) + qty);
  }

  const shop = await settingsModel.getShop();
  const bill = await billModel.create({
    userId: req.user.user_id,
    customer: String(customer).trim().slice(0, 100),
    items: [...merged].map(([id, qty]) => ({ id, qty })),
    gstRate: shop.gstRate,
  });

  await auditModel.add(req.user.username, "Bill generated", `${bill.bill} — ₹${bill.total.toFixed(2)}`);
  res.status(201).json(bill);
}
