import { useEffect, useMemo, useState } from "react";
import {
  CATEGORIES,
  daysUntil,
  parseDate,
} from "../../data/data.js";
import "./Inventory.css";

const EMPTY_FORM = {
  id: "",
  name: "",
  category: CATEGORIES[0],
  company: "",
  batch: "",
  mfg: "",
  expiry: "",
  buy: "",
  sell: "",
  qty: "",
  rack: "",
};

// Form er field gulo (label, key, type)
const FIELDS = [
  { key: "id", label: "Medicine ID", type: "text" },
  { key: "name", label: "Medicine Name", type: "text" },
  { key: "category", label: "Category", type: "select" },
  { key: "company", label: "Company", type: "text" },
  { key: "batch", label: "Batch Number", type: "text" },
  { key: "mfg", label: "Manufacture Date", type: "date" },
  { key: "expiry", label: "Expiry Date", type: "date" },
  { key: "buy", label: "Purchase Price (৳)", type: "number" },
  { key: "sell", label: "Selling Price (৳)", type: "number" },
  { key: "qty", label: "Stock Quantity", type: "number" },
  { key: "rack", label: "Rack Number", type: "text" },
];

const fmtDate = (s) =>
  parseDate(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

const money = (n) => Number(n).toFixed(2);

// Porer ID ta auto suggest kore (MED015 thakle MED016)
const nextId = (medicines) => {
  const nums = medicines
    .map((m) => /^MED(\d+)$/i.exec(m.id))
    .filter(Boolean)
    .map((r) => Number(r[1]));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return "MED" + String(next).padStart(3, "0");
};

/* ================= Add / Edit Medicine popup ================= */
// editing = null hole "Add", medicine thakle "Edit"
function MedicineModal({ medicines, editing, onClose, onSave }) {
  const isEdit = Boolean(editing);

  const [form, setForm] = useState(() =>
    isEdit
      ? {
          ...editing,
          buy: String(editing.buy),
          sell: String(editing.sell),
          qty: String(editing.qty),
        }
      : { ...EMPTY_FORM, id: nextId(medicines) }
  );
  const [error, setError] = useState("");

  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();

    // Shob field puron kora lagbe
    for (const f of FIELDS) {
      if (String(form[f.key]).trim() === "") {
        setError(`${f.label} Not entered.`);
        return;
      }
    }
    const id = form.id.trim().toUpperCase();
    if (!isEdit && medicines.some((m) => m.id.toUpperCase() === id)) {
      setError(`${id} The ID already exists. Please provide a different ID.`);
      return;
    }
    if (form.expiry <= form.mfg) {
      setError("The expiry date must be later than the manufacturing date.");
      return;
    }
    if (Number(form.buy) < 0 || Number(form.sell) < 0 || Number(form.qty) < 0) {
      setError("The price and quantity cannot be negative.");
      return;
    }

    // onSave now talks to the server. If the server refuses (duplicate ID, bad
    // dates ...) it throws, and we show that message inside the form.
    try {
      await onSave({
      id,
      name: form.name.trim(),
      category: form.category,
      company: form.company.trim(),
      batch: form.batch.trim(),
      mfg: form.mfg,
      expiry: form.expiry,
      buy: Number(form.buy),
      sell: Number(form.sell),
      qty: Math.floor(Number(form.qty)),
      rack: form.rack.trim().toUpperCase(),
      });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <form className="modal" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>{isEdit ? "✎" : "＋"}</span> {isEdit ? "Edit Medicine" : "Add New Medicine"}
        </div>

        <div className="modal-body">
          {FIELDS.map((f) => (
            <div className="form-row" key={f.key}>
              <label>
                {f.label} <span className="req">*</span>
              </label>
              {f.type === "select" ? (
                <select value={form[f.key]} onChange={(e) => change(f.key, e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type}
                  min={f.type === "number" ? 0 : undefined}
                  step={f.key === "qty" ? 1 : f.type === "number" ? "0.01" : undefined}
                  value={form[f.key]}
                  readOnly={isEdit && f.key === "id"} // Edit e ID bodlano jay na
                  className={isEdit && f.key === "id" ? "locked" : ""}
                  onChange={(e) => change(f.key, e.target.value)}
                />
              )}
            </div>
          ))}
          {error && <div className="form-error">{error}</div>}
        </div>

        <div className="modal-foot">
          <button type="button" className="btn-cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-add">
            {isEdit ? "Save Changes" : "Add Medicine"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ================= Inventory page ================= */
export default function Inventory({ medicines, rules, canDelete, onAdd, onUpdate, onDelete, onUndo, canUndo }) {
  // Admin Panel > Shop Rules theke ashe
  const LOW_STOCK_LIMIT = rules.lowStockLimit;
  const EXPIRING_SOON_DAYS = rules.expiryDays;

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null); // Edit korar medicine
  const [confirmDel, setConfirmDel] = useState(null); // Delete korar age jiggesh
  const [toast, setToast] = useState("");

  // Toast 2.5 second por nijei chole jabe
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines.filter((m) => {
      const matchCat = category === "All" || m.category === category;
      const matchSearch =
        !q ||
        [m.id, m.name, m.company, m.batch, m.rack].some((v) => String(v).toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [medicines, search, category]);

  const rowClass = (m) => {
    const days = daysUntil(m.expiry);
    if (days < 0) return "expired";
    if (days <= EXPIRING_SOON_DAYS) return "soon";
    return "";
  };

  const openAdd = () => {
    setEditing(null);
    setShowModal(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
  };

  // async: waits for the database. Errors are NOT caught here on purpose -
  // the form (above) catches them and shows the message to the user.
  const handleSave = async (med) => {
    if (editing) {
      await onUpdate(editing.id, med);
      setToast(`✅ ${med.name} updated successfully!`);
    } else {
      await onAdd(med);
      setToast(`✅ ${med.name} added successfully!`);
    }
    closeModal();
  };

  const confirmDelete = async () => {
    try {
      await onDelete(confirmDel.id);
      setToast(`🗑 ${confirmDel.name} Deleted successfully. You can restore it later using "Undo Delete".`);
    } catch (err) {
      setToast(`⚠ ${err.message}`);
    }
    setConfirmDel(null);
  };

  const handleUndo = async () => {
    try {
      await onUndo();
      setToast("↩ The last deleted item has been restored.");
    } catch (err) {
      setToast(`⚠ ${err.message}`);
    }
  };

  const handleRefresh = () => {
    setSearch("");
    setCategory("All");
    setToast("🔄 Refreshed");
  };

  return (
    <div className="inventory">
      <div className="inv-top">
        <h1>💊 Medicine Inventory</h1>
        <div className="inv-actions">
          {canDelete && (
            <button
              className="btn-undo"
              onClick={handleUndo}
              disabled={!canUndo}
              title="Restore the last deleted medicine."
            >
              ↩ Undo Delete
            </button>
          )}
          <button className="btn-refresh" onClick={handleRefresh}>
            ↻ Refresh
          </button>
          <button className="btn-new" onClick={openAdd}>
            + Add Medicine
          </button>
        </div>
      </div>

      <div className="inv-filter">
        <div className="search-box">
          <span>🔍</span>
          <input
            type="text"
            placeholder="Search name, ID, company, batch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <label>Category:</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="All">All</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Category</th>
              <th>Company</th>
              <th>Batch No.</th>
              <th>Mfg Date</th>
              <th>Exp Date</th>
              <th className="num">Buy ৳</th>
              <th className="num">Sell ৳</th>
              <th className="num">Qty</th>
              <th>Rack</th>
              <th className="act">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className={rowClass(m)}>
                <td>{m.id}</td>
                <td>{m.name}</td>
                <td>{m.category}</td>
                <td>{m.company}</td>
                <td>{m.batch}</td>
                <td>{fmtDate(m.mfg)}</td>
                <td>{fmtDate(m.expiry)}</td>
                <td className="num">{money(m.buy)}</td>
                <td className="num">{money(m.sell)}</td>
                <td className={`num ${Number(m.qty) < LOW_STOCK_LIMIT ? "low" : ""}`}>{m.qty}</td>
                <td>{m.rack}</td>
                <td className="act">
                  <button className="btn-edit" onClick={() => openEdit(m)}>
                    Edit
                  </button>
                  {canDelete && (
                    <button className="btn-del" onClick={() => setConfirmDel(m)}>
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={12} className="empty">
                  No medicine was found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="inv-footer">
        <span>
          Showing {rows.length} of {medicines.length} medicines
        </span>
        <span className="legend-inline">
          <i className="lg expired" /> Expired <i className="lg soon" /> Expiring soon{" "}
          <i className="lg lowq" /> Low stock
        </span>
      </div>

      {showModal && (
        <MedicineModal
          medicines={medicines}
          editing={editing}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}

      {/* Delete korar age jiggesh */}
      {confirmDel && (
        <div className="modal-overlay" onMouseDown={() => setConfirmDel(null)}>
          <div className="modal confirm" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">🗑 Delete Medicine</div>
            <div className="modal-body">
              <p>
                <strong>{confirmDel.name}</strong> ({confirmDel.id}) Will you delete it?
              </p>
              <p className="confirm-note">You can restore it later using "Undo Delete."</p>
            </div>
            <div className="modal-foot">
              <button className="btn-cancel" onClick={() => setConfirmDel(null)}>
                Cancel
              </button>
              <button className="btn-danger" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}