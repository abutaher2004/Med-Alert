import { useMemo, useState } from "react";
import { LOW_STOCK_LIMIT, EXPIRING_SOON_DAYS, daysUntil, parseDate, toDateStr } from "../../data/data.js";
import "./Reports.css";

const TABS = [
  { key: "sales", label: "📈 Sales" },
  { key: "top", label: "🏆 Top Selling" },
  { key: "stock", label: "📦 Stock" },
  { key: "expiry", label: "⏰ Expiry" },
  { key: "profit", label: "💰 Profit" },
];

const money = (n) => Number(n).toFixed(2);
const inr = (n) => "৳" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (s) =>
  parseDate(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

// CSV download (Excel e khola jay)
const downloadCSV = (filename, columns, rows) => {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = columns.map((c) => esc(c.label)).join(",");
  const body = rows.map((r) => columns.map((c) => esc(r[c.key])).join(",")).join("\n");
  const blob = new Blob(["﻿" + head + "\n" + body], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export default function Reports({ medicines, sales }) {
  const [tab, setTab] = useState("sales");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [stockFilter, setStockFilter] = useState("all"); // all | low | out

  const usesDate = ["sales", "top", "profit"].includes(tab);

  // Date filter onujayi bikri
  const filteredSales = useMemo(
    () =>
      sales
        .filter((s) => (!from || s.date >= from) && (!to || s.date <= to))
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id)),
    [sales, from, to]
  );

  const setQuick = (kind) => {
    const now = new Date();
    const today = toDateStr(now);
    if (kind === "today") {
      setFrom(today);
      setTo(today);
    } else if (kind === "month") {
      setFrom(toDateStr(new Date(now.getFullYear(), now.getMonth(), 1)));
      setTo(today);
    } else {
      setFrom("");
      setTo("");
    }
  };

  // Prottek tab er data: summary box + column + row
  const report = useMemo(() => {
    const buyOf = (id) => medicines.find((m) => m.id === id)?.buy;

    /* ---------- Sales ---------- */
    if (tab === "sales") {
      const total = filteredSales.reduce((s, x) => s + x.amount, 0);
      const bills = filteredSales.length;
      return {
        title: "Sales Report",
        file: "sales-report.csv",
        summary: [
          { label: "Total Sales", value: inr(total), cls: "green" },
          { label: "Total Bills", value: bills, cls: "blue" },
          { label: "Average Bill", value: inr(bills ? total / bills : 0), cls: "purple" },
        ],
        columns: [
          { key: "date", label: "Date" },
          { key: "bill", label: "Bill No" },
          { key: "customer", label: "Customer" },
          { key: "items", label: "Items", num: true },
          { key: "amount", label: "Total (৳)", num: true },
        ],
        rows: filteredSales.map((s) => ({
          id: s.id,
          date: fmtDate(s.date),
          bill: s.bill || "—",
          customer: s.customer || "—",
          items: s.items ? s.items.reduce((n, i) => n + i.qty, 0) : "—",
          amount: money(s.amount),
        })),
        empty: "There are no sales at the moment.",
      };
    }

    /* ---------- Top Selling ---------- */
    if (tab === "top") {
      const map = {};
      filteredSales.forEach((s) =>
        (s.items || []).forEach((i) => {
          map[i.name] = map[i.name] || { name: i.name, qty: 0, revenue: 0 };
          map[i.name].qty += i.qty;
          map[i.name].revenue += i.qty * i.price;
        })
      );
      const list = Object.values(map).sort((a, b) => b.qty - a.qty);
      return {
        title: "Top Selling Medicines",
        file: "top-selling.csv",
        summary: [
          { label: "Medicines Sold", value: list.length, cls: "blue" },
          { label: "Total Units", value: list.reduce((n, x) => n + x.qty, 0), cls: "green" },
          { label: "Best Seller", value: list[0]?.name || "—", cls: "yellow", small: true },
        ],
        columns: [
          { key: "rank", label: "#" },
          { key: "name", label: "Medicine" },
          { key: "qty", label: "Units Sold", num: true },
          { key: "revenue", label: "Revenue (৳)", num: true },
        ],
        rows: list.map((x, i) => ({ id: x.name, rank: i + 1, name: x.name, qty: x.qty, revenue: money(x.revenue) })),
        empty: "The top-selling medicines will be displayed here when bills are generated from the Billing section.",
      };
    }

    /* ---------- Stock ---------- */
    if (tab === "stock") {
      const status = (m) => (Number(m.qty) <= 0 ? "Out of stock" : Number(m.qty) < LOW_STOCK_LIMIT ? "Low" : "In stock");
      const all = medicines;
      const list = all.filter((m) => {
        if (stockFilter === "low") return Number(m.qty) > 0 && Number(m.qty) < LOW_STOCK_LIMIT;
        if (stockFilter === "out") return Number(m.qty) <= 0;
        return true;
      });
      const value = all.reduce((s, m) => s + Number(m.qty) * Number(m.buy), 0);
      return {
        title: "Stock Report",
        file: "stock-report.csv",
        summary: [
          { label: "Total Medicines", value: all.length, cls: "blue" },
          { label: "Low Stock", value: all.filter((m) => m.qty > 0 && m.qty < LOW_STOCK_LIMIT).length, cls: "yellow" },
          { label: "Out of Stock", value: all.filter((m) => m.qty <= 0).length, cls: "red" },
          { label: "Stock Value (buy)", value: inr(value), cls: "green" },
        ],
        columns: [
          { key: "id", label: "ID" },
          { key: "name", label: "Medicine" },
          { key: "category", label: "Category" },
          { key: "qty", label: "Qty", num: true },
          { key: "buy", label: "Buy ৳", num: true },
          { key: "sell", label: "Sell ৳", num: true },
          { key: "value", label: "Stock Value ৳", num: true },
          { key: "status", label: "Status", badge: true },
        ],
        rows: list.map((m) => ({
          id: m.id,
          name: m.name,
          category: m.category,
          qty: m.qty,
          buy: money(m.buy),
          sell: money(m.sell),
          value: money(m.qty * m.buy),
          status: status(m),
        })),
        empty: "No medicine found.",
      };
    }

    /* ---------- Expiry ---------- */
    if (tab === "expiry") {
      const list = medicines
        .map((m) => ({ ...m, days: daysUntil(m.expiry) }))
        .filter((m) => m.days <= EXPIRING_SOON_DAYS)
        .sort((a, b) => a.days - b.days);
      const expired = list.filter((m) => m.days < 0);
      const soon = list.filter((m) => m.days >= 0);
      const loss = expired.reduce((s, m) => s + m.qty * m.buy, 0);
      const atRisk = soon.reduce((s, m) => s + m.qty * m.buy, 0);
      return {
        title: "Expiry Report",
        file: "expiry-report.csv",
        summary: [
          { label: "Expired", value: expired.length, cls: "red" },
          { label: "Expiring Soon", value: soon.length, cls: "yellow" },
          { label: "Loss (Expired)", value: inr(loss), cls: "red" },
          { label: "At Risk (Soon)", value: inr(atRisk), cls: "yellow" },
        ],
        columns: [
          { key: "id", label: "ID" },
          { key: "name", label: "Medicine" },
          { key: "expiry", label: "Exp Date" },
          { key: "left", label: "Days" },
          { key: "qty", label: "Qty", num: true },
          { key: "cost", label: "Cost ৳", num: true },
          { key: "status", label: "Status", badge: true },
        ],
        rows: list.map((m) => ({
          id: m.id,
          name: m.name,
          expiry: fmtDate(m.expiry),
          left: m.days < 0 ? `${-m.days}Days ago.` : `${m.days} Days remaining.`,
          qty: m.qty,
          cost: money(m.qty * m.buy),
          status: m.days < 0 ? "Expired" : "Expiring soon",
        })),
        empty: "No medicines have expired, and none are nearing expiration. ✅",
      };
    }

    /* ---------- Profit ---------- */
    // Bikri dam (GST chara) - kena dam. Shudhu Billing theke kora bill gulo dhora hoy.
    const bills = filteredSales.filter((s) => s.items && s.items.length);
    const rows = bills.map((s) => {
      const revenue = s.items.reduce((n, i) => n + i.qty * i.price, 0);
      const cost = s.items.reduce((n, i) => n + i.qty * Number(i.buy ?? buyOf(i.id) ?? i.price) /* i.buy = cost saved on the sale row (database) */, 0);
      return { s, revenue, cost, profit: revenue - cost };
    });
    const revenue = rows.reduce((n, r) => n + r.revenue, 0);
    const cost = rows.reduce((n, r) => n + r.cost, 0);
    const profit = revenue - cost;
    return {
      title: "Profit Report",
      file: "profit-report.csv",
      summary: [
        { label: "Revenue (Excluding GST.)", value: inr(revenue), cls: "blue" },
        { label: "Cost", value: inr(cost), cls: "yellow" },
        { label: "Net Profit", value: inr(profit), cls: profit >= 0 ? "green" : "red" },
        { label: "Margin", value: (revenue ? (profit / revenue) * 100 : 0).toFixed(1) + "%", cls: "purple" },
      ],
      columns: [
        { key: "date", label: "Date" },
        { key: "bill", label: "Bill No" },
        { key: "revenue", label: "Revenue ৳", num: true },
        { key: "cost", label: "Cost ৳", num: true },
        { key: "profit", label: "Profit ৳", num: true, sign: true },
        { key: "margin", label: "Margin", num: true },
      ],
      rows: rows.map((r) => ({
        id: r.s.id,
        date: fmtDate(r.s.date),
        bill: r.s.bill,
        revenue: money(r.revenue),
        cost: money(r.cost),
        profit: money(r.profit),
        margin: (r.revenue ? (r.profit / r.revenue) * 100 : 0).toFixed(1) + "%",
      })),
      note: "Note: GST is not included in the profit calculation. Only bills generated through the Billing section are considered (excluding demo sales).",
      empty: "Profit will be displayed here when bills are generated through the Billing section..",
    };
  }, [tab, medicines, filteredSales, stockFilter]);

  const rangeText = usesDate
    ? from || to
      ? `${from ? fmtDate(from) : "Shuru"} — ${to ? fmtDate(to) : "So far."}`
      : "Always."
    : "";

  return (
    <div className="reports">
      <div className="rep-top">
        <h1>📊 Reports</h1>
        <div className="rep-actions">
          <button className="btn-csv" onClick={() => downloadCSV(report.file, report.columns, report.rows)}>
            ⬇ CSV Download
          </button>
          <button className="btn-print" onClick={() => window.print()}>
            🖨 Print / PDF
          </button>
        </div>
      </div>

      {/* Tab */}
      <div className="rep-tabs">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? "active" : ""} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Filter */}
      {usesDate && (
        <div className="rep-filter">
          <label>From</label>
          <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          <label>To</label>
          <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          <button onClick={() => setQuick("today")}>Today</button>
          <button onClick={() => setQuick("month")}>This Month</button>
          <button onClick={() => setQuick("all")}>All</button>
        </div>
      )}

      {tab === "stock" && (
        <div className="rep-filter">
          {[
            ["all", "All"],
            ["low", "Low Stock"],
            ["out", "Out of Stock"],
          ].map(([k, l]) => (
            <button key={k} className={stockFilter === k ? "on" : ""} onClick={() => setStockFilter(k)}>
              {l}
            </button>
          ))}
        </div>
      )}

      {/* Print e ei part ta-i ashbe */}
      <div className="rep-printable">
        <div className="print-head">
          <strong>Smart Pharmacy</strong> — {report.title}
          <br />
          <span>
            Generated: {fmtDate(toDateStr(new Date()))}
            {rangeText && ` • ${rangeText}`}
          </span>
        </div>

        <div className="rep-summary">
          {report.summary.map((s) => (
            <div key={s.label} className={`rep-card ${s.cls}`}>
              <div className={`rep-value ${s.small ? "small" : ""}`}>{s.value}</div>
              <div className="rep-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="rep-table-wrap">
          <table>
            <thead>
              <tr>
                {report.columns.map((c) => (
                  <th key={c.key} className={c.num ? "num" : ""}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r) => (
                <tr key={r.id}>
                  {report.columns.map((c) => (
                    <td
                      key={c.key}
                      className={[
                        c.num ? "num" : "",
                        c.sign ? (Number(r[c.key]) >= 0 ? "pos" : "neg") : "",
                      ].join(" ")}
                    >
                      {c.badge ? (
                        <span className={`badge ${String(r[c.key]).toLowerCase().replace(/\s+/g, "-")}`}>
                          {r[c.key]}
                        </span>
                      ) : (
                        r[c.key]
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              {report.rows.length === 0 && (
                <tr>
                  <td colSpan={report.columns.length} className="empty">
                    {report.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {report.note && <p className="rep-note">{report.note}</p>}
      </div>
    </div>
  );
}