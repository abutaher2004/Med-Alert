// =====================================================================
// controllers/medicineController.js  -  Inventory page (list/add/edit/delete/undo)
// =====================================================================
import { HttpError } from "../utils/httpError.js";
import { medicineModel } from "../models/medicineModel.js";
import { auditModel } from "../models/auditModel.js";

// Checks the data sent from the Add/Edit form (same rules as the React form,
// repeated here because the server must never trust the browser).
function cleanMedicine(body) {
  const text = (v) => String(v ?? "").trim();
  const m = {
    id: text(body.id).toUpperCase(),
    name: text(body.name),
    category: text(body.category),
    company: text(body.company),
    batch: text(body.batch),
    mfg: text(body.mfg),
    expiry: text(body.expiry),
    buy: Number(body.buy),
    sell: Number(body.sell),
    qty: Math.floor(Number(body.qty)),
    rack: text(body.rack).toUpperCase(),
  };

  const missing = ["id", "name", "category", "company", "batch", "mfg", "expiry", "rack"].filter((k) => !m[k]);
  if (missing.length) throw new HttpError(400, `Missing: ${missing.join(", ")}.`);
  if (![m.buy, m.sell, m.qty].every(Number.isFinite)) throw new HttpError(400, "Price and quantity must be numbers.");
  if (m.buy < 0 || m.sell < 0 || m.qty < 0) throw new HttpError(400, "Price or quantity cannot be negative.");
  if (m.expiry <= m.mfg) throw new HttpError(400, "Expiry date must be after the manufacture date.");
  return m;
}

// GET /api/medicines
export async function list(req, res) {
  res.json(await medicineModel.listAll());
}

// POST /api/medicines
export async function create(req, res) {
  const m = cleanMedicine(req.body);
  if (!(await medicineModel.categoryExists(m.category))) throw new HttpError(400, `Unknown category: ${m.category}`);
  if (await medicineModel.findByCode(m.id, true)) {
    throw new HttpError(409, `${m.id} already exists (it may have been deleted earlier). Use another ID.`);
  }

  const saved = await medicineModel.insert(m);
  await auditModel.add(req.user.username, "Medicine added", `${saved.name} (${saved.id})`);
  res.status(201).json(saved);
}

// PUT /api/medicines/:code
export async function update(req, res) {
  const code = req.params.code.toUpperCase();
  const m = cleanMedicine({ ...req.body, id: code }); // the ID in the URL wins
  if (!(await medicineModel.categoryExists(m.category))) throw new HttpError(400, `Unknown category: ${m.category}`);
  if (!(await medicineModel.findByCode(code))) throw new HttpError(404, "Medicine not found.");

  const saved = await medicineModel.update(code, m);
  await auditModel.add(req.user.username, "Medicine edited", `${saved.name} (${code})`);
  res.json(saved);
}

// DELETE /api/medicines/:code   (soft delete, can be undone)
export async function remove(req, res) {
  const code = req.params.code.toUpperCase();
  const found = await medicineModel.findByCode(code);
  if (!found) throw new HttpError(404, "Medicine not found.");

  await medicineModel.softDelete(code);
  await auditModel.add(req.user.username, "Medicine deleted", `${found.name} (${code})`);
  res.json({ ok: true });
}

// POST /api/medicines/:code/restore   ("Undo Delete")
export async function restore(req, res) {
  const code = req.params.code.toUpperCase();
  if (!(await medicineModel.restore(code))) throw new HttpError(404, "Nothing to restore for this ID.");

  const back = await medicineModel.findByCode(code);
  await auditModel.add(req.user.username, "Delete undone", `${back.name} (${code})`);
  res.json(back);
}
