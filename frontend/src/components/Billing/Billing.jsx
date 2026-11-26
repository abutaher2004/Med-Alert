import { useEffect, useMemo, useState } from "react";
import { daysUntil, toDateStr } from "../../data/data.js";
import "./Billing.css";

const LINE = "=".repeat(48);
const DASH = "-".repeat(48);

const money = (n) => Number(n).toFixed(2);
const center = (t) => " ".repeat(Math.max(0, Math.floor((48 - t.length) / 2))) + t;
const row = (left, right) => left + right.padStart(48 - left.length);

// Invoice er text (3 nombor pic er moto receipt)
const buildInvoice = (inv, rules) => {
  const dateStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const lines = [
    LINE,
    center(rules.pharmacyName),
    center(rules.tagline),
    LINE,
    `Bill No       : ${inv.bill}`,
    `Date          : ${dateStr}`,
    inv.customer ? `Customer      : ${inv.customer}` : null,
    DASH,
    "Medicine".padEnd(24) + "Qty".padStart(4) + "Price".padStart(9) + "Total".padStart(11),
    DASH,
    ...inv.items.map(
      (i) =>
        i.name.slice(0, 23).padEnd(24) +
        String(i.qty).padStart(4) +
        money(i.price).padStart(9) +
        money(i.qty * i.price).padStart(11)
    ),
    DASH,
    row("Subtotal:", money(inv.subtotal)),
    row(`GST (${rules.gstRate}%):`, money(inv.gst)),
    LINE,
    row("GRAND TOTAL (৳):", money(inv.total)),
    LINE,
    center(rules.footer1),
    center(rules.footer2),
    LINE,
  ];
  return lines.filter((l) => l !== null).join("\n");
};

export default function Billing({ medicines, sales, rules, onGenerate }) {
  const [search, setSearch] = useState("");
  const [showList, setShowList] = useState(false);
  const [selected, setSelected] = useState(null); // dropdown theke select kora osud
  const [cart, setCart] = useState([]); // [{ id, name, qty, price }]
  const [customer, setCustomer] = useState("");
  const [qtyDialog, setQtyDialog] = useState(null); // { med, available }
  const [qtyValue, setQtyValue] = useState("1");
  const [qtyError, setQtyError] = useState("");
  const [invoice, setInvoice] = useState(null); // { text }
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false); // true while the server is saving the bill

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // Aajker bill number: PH-20261020-0001
  const billNo = useMemo(() => {
    const today = toDateStr(new Date());
    const prefix = "PH-" + today.replace(/-/g, "") + "-";
    const count = sales.filter((s) => s.bill && s.bill.startsWith(prefix)).length;
    return prefix + String(count + 1).padStart(4, "0");
  }, [sales]);

  // Search er suggestion list
  const suggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return medicines
      .filter((m) => m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q))
      .slice(0, 8);
  }, [search, medicines]);

  const inCart = (id) => cart.find((c) => c.id === id)?.qty || 0;

  const pickSuggestion = (m) => {
    setSearch(m.name);
    setSelected(m);
    setShowList(false);
  };

  const onSearchChange = (e) => {
    setSearch(e.target.value);
    setSelected(null);
    setShowList(true);
  };

  // "Add to Cart" click
  const handleAddToCart = () => {
    let med = selected;
    if (!med) {
      const q = search.trim().toLowerCase();
      med =
        medicines.find((m) => m.name.toLowerCase() === q) ||
        (suggestions.length === 1 ? suggestions[0] : null);
    }
    if (!med) {
      setToast("⚠ Select a medicine by clicking on it from the list.");
      return;
    }
    if (daysUntil(med.expiry) < 0) {
      setToast(`⛔ ${med.name} Expired medicines cannot be sold.`);
      return;
    }
    const available = med.qty - inCart(med.id);
    if (available <= 0) {
      setToast(`⚠ ${med.name} er stock sesh.`);
      return;
    }
    setQtyDialog({ med, available });
    setQtyValue("1");
    setQtyError("");
    setShowList(false);
  };

  // Quantity popup er OK
  const confirmQty = (e) => {
    e.preventDefault();
    const n = Number(qtyValue);
    const { med, available } = qtyDialog;
    if (!Number.isInteger(n) || n < 1) {
      setQtyError("Please enter a quantity of 1 or more.");
      return;
    }
    if (n > available) {
      setQtyError(`Matro ${available} unit ache.`);
      return;
    }
    setCart((prev) => {
      const found = prev.find((c) => c.id === med.id);
      if (found) return prev.map((c) => (c.id === med.id ? { ...c, qty: c.qty + n } : c));
      return [
        ...prev,
        { id: med.id, name: med.name, qty: n, price: Number(med.sell), buy: Number(med.buy) },
      ];
    });
    setQtyDialog(null);
    setSearch("");
    setSelected(null);
  };

  const removeItem = (id) => setCart((prev) => prev.filter((c) => c.id !== id));

  const clearCart = () => {
    setCart([]);
    setCustomer("");
    setSearch("");
    setSelected(null);
  };

  // Bill Summary auto hishab
  const subtotal = cart.reduce((s, c) => s + c.qty * c.price, 0);
  const gst = Math.round(subtotal * rules.gstRate) / 100; // GST % Admin Panel theke ashe, 2 ghor porjonto
  const total = subtotal + gst;

  // "Generate Bill" click
  const generateBill = async () => {
    if (cart.length === 0) {
      setToast("⚠ The cart is empty. Please add a medicine first.");
      return;
    }
    if (saving) return; // ignore double clicks
    setSaving(true);
    try {
      // We send ONLY ids + quantities. The server looks up the prices, adds GST,
      // picks the bill number, saves everything and the database triggers
      // subtract the stock. If anything is wrong (not enough stock, expired
      // medicine) it throws and nothing is saved.
      const saved = await onGenerate({
        customer: customer.trim(),
        items: cart.map((c) => ({ id: c.id, qty: c.qty })),
      });

      // The invoice is printed from the SERVER's answer, so it always matches the database
      const inv = {
        bill: saved.bill,
        customer: saved.customer,
        items: saved.items,
        subtotal: saved.subtotal,
        gst: saved.gst,
        total: saved.total,
      };
      setInvoice({ text: buildInvoice(inv, rules) });
      clearCart();
    } catch (err) {
      setToast(`⚠ ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // "Save Invoice" = print / PDF save
  const saveInvoice = () => window.print();

  return (
    <div className="billing">
      <div className="bill-top">
        <h1>🛒 Point of Sale — Billing</h1>
        <span className="bill-no">Bill: {billNo}</span>
      </div>

      <div className="bill-layout">
        {/* ---------- Bam pash: search + cart ---------- */}
        <div className="bill-left">
          <div className="bill-search-row">
            <label>Search Medicine:</label>
            <div className="bill-search">
              <input
                type="text"
                placeholder="Enter the medicine name..."
                value={search}
                onChange={onSearchChange}
                onFocus={() => setShowList(true)}
                onKeyDown={(e) => e.key === "Enter" && handleAddToCart()}
                autoComplete="off"
              />
              {showList && suggestions.length > 0 && (
                <ul className="suggest">
                  {suggestions.map((m) => {
                    const expired = daysUntil(m.expiry) < 0;
                    return (
                      <li
                        key={m.id}
                        className={expired || m.qty <= 0 ? "disabled" : ""}
                        onMouseDown={() => pickSuggestion(m)}
                      >
                        <span>{m.name}</span>
                        <small>
                          {expired
                            ? "EXPIRED"
                            : m.qty <= 0
                            ? "Out of stock"
                            : `${m.qty} units • ৳${money(m.sell)}`}
                        </small>
                      </li>
                    );
                  })}
                </ul>
              )}
              {showList && search.trim() && suggestions.length === 0 && (
                <ul className="suggest">
                  <li className="disabled">
                    <span>No medicine found.</span>
                  </li>
                </ul>
              )}
            </div>
            <button className="btn-cart" onClick={handleAddToCart}>
              Add to Cart
            </button>
          </div>

          <div className="cart-wrap" onMouseDown={() => setShowList(false)}>
            <table>
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Qty</th>
                  <th>Unit Price (৳)</th>
                  <th>Line Total (৳)</th>
                  <th className="rm"></th>
                </tr>
              </thead>
              <tbody>
                {cart.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.qty}</td>
                    <td>{money(c.price)}</td>
                    <td>{money(c.qty * c.price)}</td>
                    <td className="rm">
                      <button className="btn-remove" onClick={() => removeItem(c.id)}>
                        ✕ Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {cart.length === 0 && <div className="cart-empty">The cart is empty. Search for a medicine above and add it to the cart.</div>}
          </div>
        </div>

        {/* ---------- Dan pash: Bill Summary ---------- */}
        <aside className="bill-right">
          <h3>Bill Summary</h3>
          <label>Customer Name (optional):</label>
          <input
            type="text"
            className="cust-input"
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
          />

          <div className="sum-line">
            <span>Subtotal:</span>
            <strong>৳{money(subtotal)}</strong>
          </div>
          <div className="sum-line muted">
            <span>GST ({rules.gstRate}%):</span>
            <span>৳{money(gst)}</span>
          </div>
          <div className="sum-line grand">
            <span>GRAND TOTAL:</span>
            <strong>৳{money(total)}</strong>
          </div>

          <button className="btn-generate" onClick={generateBill} disabled={saving}>
            {saving ? "Saving..." : "✓ Generate Bill"}
          </button>
          <button className="btn-clear" onClick={clearCart}>
            Clear Cart
          </button>
        </aside>
      </div>

      {/* ---------- Quantity popup ---------- */}
      {qtyDialog && (
        <div className="bill-overlay" onMouseDown={() => setQtyDialog(null)}>
          <form className="qty-box" onSubmit={confirmQty} onMouseDown={(e) => e.stopPropagation()}>
            <div className="qty-head">Input</div>
            <div className="qty-body">
              <span className="qty-icon">?</span>
              <div>
                <p>
                  Enter quantity to add:
                  <br />
                  <b>{qtyDialog.med.name}</b>
                  <br />
                  (Available: {qtyDialog.available} units)
                </p>
                <input
                  type="number"
                  min="1"
                  autoFocus
                  value={qtyValue}
                  onChange={(e) => setQtyValue(e.target.value)}
                />
                {qtyError && <div className="qty-error">{qtyError}</div>}
              </div>
            </div>
            <div className="qty-foot">
              <button type="submit" className="btn-ok">
                OK
              </button>
              <button type="button" className="btn-cancel-s" onClick={() => setQtyDialog(null)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ---------- Invoice popup ---------- */}
      {invoice && (
        <div className="bill-overlay invoice-overlay">
          <div className="invoice-box">
            <div className="invoice-title">Invoice</div>
            <pre className="invoice-sheet">{invoice.text}</pre>
            <div className="invoice-foot">
              <button className="btn-save" onClick={saveInvoice}>
                🖨 Save Invoice
              </button>
              <button className="btn-close" onClick={() => setInvoice(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="bill-toast">{toast}</div>}
    </div>
  );
}