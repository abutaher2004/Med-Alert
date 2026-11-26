import { useMemo } from "react";
import {
  CATEGORY_COLORS,
  daysUntil,
  parseDate,
  toDateStr,
} from "../../data/data.js";
import "./Dashboard.css";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// GST er karone poisha ashe, tai 2 ghor porjonto round kora
const r2 = (n) => Math.round(n * 100) / 100;

// Monthly Sales: area line chart (dashed grid, niche month, baam e taka)
function SalesLineChart({ data }) {
  const W = 600;
  const H = 250;
  const L = 64; // baam e number er jaygay
  const R = 44; // dane e jaygay (last month er nam jeno kete na jay)
  const T = 16;
  const B = 36; // niche month er jaygay
  const innerW = W - L - R;
  const innerH = H - T - B;

  const values = data.map((d) => d.amount);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (max === min) {
    min = 0;
    max = max || 1;
  }

  const x = (i) => L + (data.length === 1 ? innerW / 2 : (i * innerW) / (data.length - 1));
  const y = (v) => T + innerH - ((v - min) / (max - min)) * innerH;

  const points = data.map((d, i) => [x(i), y(d.amount)]);
  const line = points.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  const area = `${line} L${points[points.length - 1][0]},${T + innerH} L${points[0][0]},${T + innerH} Z`;

  // baam er 4 ta number: sobcheye kom theke sobcheye beshi porjonto
  const ticks = [0, 1, 2, 3].map((i) => min + ((max - min) * i) / 3);

  return (
    <svg className="line-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Monthly sales line chart">
      <defs>
        <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--green)" stopOpacity="0.38" />
          <stop offset="100%" stopColor="var(--green)" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* aariya (horizontal) dashed line + baam er number */}
      {ticks.map((t) => (
        <g key={t}>
          <line className="lc-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
          <text className="lc-ytxt" x={L - 10} y={y(t) + 4} textAnchor="end">
            {t.toFixed(2)}
          </text>
        </g>
      ))}

      {/* lomba (vertical) dashed line + niche month */}
      {data.map((d, i) => (
        <g key={d.label}>
          <line className="lc-grid" x1={x(i)} x2={x(i)} y1={T} y2={T + innerH} />
          <text className="lc-xtxt" x={x(i)} y={H - 10} textAnchor="middle">
            {d.label}
          </text>
        </g>
      ))}

      <path d={area} fill="url(#salesFill)" />
      <path d={line} className="lc-line" />

      {points.map((p, i) => (
        <circle key={data[i].label} className="lc-dot" cx={p[0]} cy={p[1]} r="4">
          <title>
            {data[i].label}:  ৳{data[i].amount}
          </title>
        </circle>
      ))}
    </svg>
  );
}

// Stock by Category: donut chart (ring er upor %, bhitore category nam)
function DonutChart({ categories, total }) {
  const S = 320; // svg size
  const C = S / 2;
  const R = 150; // baire er radius
  const r = 98; // bhitore er radius (fanka jaygar)
  const rad = (deg) => ((deg - 90) * Math.PI) / 180;
  const pt = (radius, deg) => [C + radius * Math.cos(rad(deg)), C + radius * Math.sin(rad(deg))];

  let start = 0;
  const slices = categories.map((c) => {
    const sweep = (c.count / total) * 360;
    const s = { ...c, start, end: start + sweep, mid: start + sweep / 2, sweep };
    start += sweep;
    return s;
  });

  const arc = (s) => {
    const [x1, y1] = pt(R, s.start);
    const [x2, y2] = pt(R, s.end);
    const [x3, y3] = pt(r, s.end);
    const [x4, y4] = pt(r, s.start);
    const big = s.sweep > 180 ? 1 : 0;
    return `M${x1},${y1} A${R},${R} 0 ${big} 1 ${x2},${y2} L${x3},${y3} A${r},${r} 0 ${big} 0 ${x4},${y4} Z`;
  };

  return (
    <svg className="donut" viewBox={`0 0 ${S} ${S}`} role="img" aria-label="Stock by category donut chart">
      {slices.length === 0 && <circle cx={C} cy={C} r={(R + r) / 2} fill="none" stroke="var(--border)" strokeWidth={R - r} />}

      {slices.length === 1 && (
        <circle cx={C} cy={C} r={(R + r) / 2} fill="none" stroke={slices[0].color} strokeWidth={R - r} />
      )}

      {slices.length > 1 &&
        slices.map((s) => (
          <path key={s.name} d={arc(s)} fill={s.color} className="donut-slice">
            <title>
              {s.name}: {s.count} ({s.percent}%)
            </title>
          </path>
        ))}

      {/* ring er upor % */}
      {slices.map((s) => {
        if (s.percent < 4) return null;
        const [x, y] = pt((R + r) / 2, slices.length === 1 ? 0 : s.mid);
        return (
          <text key={s.name} className="donut-pct" x={x} y={y + 5} textAnchor="middle">
            {s.percent}%
          </text>
        );
      })}

      {/* bhitore category er nam (segment er rong e) */}
      {slices.length > 1 &&
        slices.map((s) => {
          const [x, y] = pt(r - 42, s.mid); // oi segment er pasei nam
          return (
            <text key={s.name} className="donut-name" x={x} y={y + 4} textAnchor="middle" fill={s.color}>
              {s.name}
            </text>
          );
        })}

      {slices.length === 1 && (
        <text className="donut-name" x={C} y={C + 4} textAnchor="middle" fill={slices[0].color}>
          {slices[0].name}
        </text>
      )}
    </svg>
  );
}

// medicines ar sales App.jsx theke ashe, tai Inventory te add korle ekhane auto bodlay
export default function Dashboard({ user, medicines, sales, rules }) {
  // Admin Panel > Shop Rules theke ashe
  const LOW_STOCK_LIMIT = rules.lowStockLimit;
  const EXPIRING_SOON_DAYS = rules.expiryDays;

  const data = useMemo(() => {
    // --- Top 5 box ---
    const total = medicines.length;
    const lowStock = medicines.filter((m) => Number(m.qty) < LOW_STOCK_LIMIT).length;
    const expired = medicines.filter((m) => daysUntil(m.expiry) < 0).length;

    const today = toDateStr(new Date());
    const todaySales = r2(sales.filter((s) => s.date === today).reduce((sum, s) => sum + s.amount, 0));
    const totalRevenue = r2(sales.reduce((sum, s) => sum + s.amount, 0));

    // --- Stock by category (pie) ---
    const categories = Object.keys(CATEGORY_COLORS)
      .map((name) => {
        const count = medicines.filter((m) => m.category === name).length;
        return {
          name,
          count,
          percent: total ? Math.round((count / total) * 100) : 0,
          color: CATEGORY_COLORS[name],
        };
      })
      .filter((c) => c.count > 0);

    let acc = 0;
    const pie = categories.length
      ? categories
          .map((c) => {
            const start = acc;
            acc += (c.count / total) * 100;
            return `${c.color} ${start}% ${acc}%`;
          })
          .join(", ")
      : "#1a2744 0% 100%";

    // --- Monthly sales (last 6 months) ---
    const now = new Date();
    const monthly = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const amount = sales
        .filter((s) => {
          const sd = parseDate(s.date);
          return sd.getMonth() === d.getMonth() && sd.getFullYear() === d.getFullYear();
        })
        .reduce((sum, s) => sum + s.amount, 0);
      monthly.push({ label: MONTHS[d.getMonth()], amount: r2(amount) });
    }

    // --- Alerts: expired (red) + expiring soon (yellow) ---
    const alerts = medicines
      .map((m) => ({ ...m, days: daysUntil(m.expiry) }))
      .filter((m) => m.days <= EXPIRING_SOON_DAYS)
      .sort((a, b) => a.days - b.days);

    return { total, lowStock, expired, todaySales, totalRevenue, categories, pie, monthly, alerts };
  }, [medicines, sales, LOW_STOCK_LIMIT, EXPIRING_SOON_DAYS]);

  const stats = [
    { value: data.total, label: "Total Medicines", note: "All items", cls: "blue" },
    { value: data.lowStock, label: "Low Stock", note: "Need restock", cls: "yellow" },
    { value: data.expired, label: "Expired", note: "Remove ASAP", cls: "red" },
    { value: `৳${data.todaySales}`, label: "Today's Sales", note: "Revenue today", cls: "green" },
    { value: `৳${data.totalRevenue}`, label: "Total Revenue", note: "All time", cls: "purple" },
  ];

  return (
    <div className="dashboard">
      <h1>Dashboard Overview</h1>
      <p className="dash-welcome">Welcome back, {user.name} 👋</p>

      {/* Upore 5 ta box */}
      <div className="stat-grid">
        {stats.map((s) => (
          <div key={s.label} className={`stat-card ${s.cls}`}>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-note">{s.note}</div>
          </div>
        ))}
      </div>

      {/* Niche 2 ta chart box: baam e Monthly Sales line graph, dane Stock by Category pie */}
      <div className="chart-grid">
        <div className="panel">
          <h3>Monthly Sales ( ৳)</h3>
          <SalesLineChart data={data.monthly} />
        </div>

        <div className="panel">
          <h3>Stock by Category</h3>
          <div className="donut-wrap">
            <DonutChart categories={data.categories} total={data.total} />
          </div>
        </div>
      </div>

      {/* Expiry alerts */}
      <div className="alert-head">
        <h2>Active Alerts</h2>
        <span className="alert-count">{data.alerts.length} alerts</span>
      </div>
      <div className="alert-list">
        {data.alerts.map((m) => (
          <div key={m.id} className={`alert-item ${m.days < 0 ? "expired" : "soon"}`}>
            <span className="alert-dot">•</span>
            <strong>{m.days < 0 ? "EXPIRED" : "EXPIRING SOON"}</strong> — {m.name}
            <span className="alert-date">(Exp: {m.expiry})</span>
          </div>
        ))}
        {data.alerts.length === 0 && <div className="no-alert">There is no alert ✅</div>}
      </div>
    </div>
  );
}