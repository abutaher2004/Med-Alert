// =====================================================================
// controllers/alertController.js  -  GET /api/alerts
// Returns the rows of the two database VIEWS. (The React Dashboard
// still works out its own alert list, so this endpoint is an extra you
// can show in your viva / use for a future notification feature.)
// =====================================================================
import { alertModel } from "../models/alertModel.js";

export async function list(req, res) {
  const [stock, expiry] = await Promise.all([alertModel.stock(), alertModel.expiry()]);
  res.json({ stock, expiry });
}
