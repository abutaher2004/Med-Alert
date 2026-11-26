// Demo data + common helper function. Pore eta backend / database theke ashbe.

export const LOW_STOCK_LIMIT = 20; // quantity eta theke kom hole "Low Stock"
export const EXPIRING_SOON_DAYS = 30; // 30 diner moddhe expire hole "Expiring Soon"

// Category gulo ar tader color (pie chart e use hoy)
export const CATEGORY_COLORS = {
  Antibiotic: "#3b82f6",
  Painkiller: "#10b981",
  Vitamin: "#f59e0b",
  Antacid: "#ef4444",
  Antiseptic: "#8b5cf6",
  Cardiac: "#ec4899",
  "Cold & Flu": "#06b6d4",
  Diabetes: "#84cc16",
  Other: "#94a3b8",
};
export const CATEGORIES = Object.keys(CATEGORY_COLORS);

// ---------- Date helper ----------
export const toDateStr = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};

export const parseDate = (s) => new Date(s + "T00:00:00");

// Expiry te koyta din baki (minus hole expire hoye geche)
export const daysUntil = (dateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((parseDate(dateStr) - today) / 86400000);
};

// ---------- Demo medicines ----------
const med = (id, name, category, company, mfgDays, expDays, buy, sell, qty, rack) => ({
  id,
  name,
  category,
  company,
  batch: "BAT" + id.slice(3),
  mfg: addDays(mfgDays),
  expiry: addDays(expDays),
  buy,
  sell,
  qty,
  rack,
});

export const initialMedicines = [
  med("MED001", "Amoxicillin 500mg", "Antibiotic", "Sun Pharma", -700, -20, 45, 75, 150, "A1"),
  med("MED002", "Paracetamol 650mg", "Painkiller", "Cipla Ltd", -500, -100, 12, 20, 8, "A2"),
  med("MED003", "Vitamin C 500mg", "Vitamin", "Himalaya Drug", -400, 250, 30, 55, 200, "B1"),
  med("MED004", "Omeprazole 20mg", "Antacid", "Dr. Reddy", -300, 25, 25, 45, 3, "B2"),
  med("MED005", "Dettol Antiseptic 100ml", "Antiseptic", "Reckitt", -900, -600, 80, 120, 50, "C1"),
  med("MED006", "Cetirizine 10mg", "Cold & Flu", "Sun Pharma", -600, 10, 8, 15, 180, "C2"),
  med("MED007", "Metformin 500mg", "Diabetes", "Lupin Pharma", -800, -200, 18, 32, 120, "D1"),
  med("MED008", "Atenolol 50mg", "Cardiac", "Cipla Ltd", -700, -300, 22, 40, 0, "D2"),
  med("MED009", "Azithromycin 250mg", "Antibiotic", "Zydus Cadila", -650, 200, 55, 95, 75, "A3"),
  med("MED010", "Ibuprofen 400mg", "Painkiller", "Abbott India", -450, 300, 15, 28, 90, "A4"),
  med("MED011", "Calcium 500mg", "Vitamin", "Pfizer India", -350, 400, 40, 70, 99, "B3"),
  med("MED012", "Pantoprazole 40mg", "Antacid", "GSK Pharma", -500, 120, 35, 60, 65, "B4"),
  med("MED013", "Betadine Solution", "Antiseptic", "Win-Medicare", -750, 90, 90, 145, 30, "C3"),
  med("MED014", "Insulin Glargine 3ml", "Diabetes", "Novo Nordisk", -420, 500, 850, 1200, 15, "E1"),
  med("MED015", "Amlodipine 5mg", "Cardiac", "Torrent Pharma", -300, 600, 12, 22, 178, "D3"),
];

// ---------- Demo sales (Billing banale ekhane real bikri joma hobe) ----------
export const initialSales = [
  { id: 1, date: addDays(0), amount: 250 },
  { id: 2, date: addDays(0), amount: 180 },
  { id: 3, date: addDays(-12), amount: 420 },
  { id: 4, date: addDays(-35), amount: 900 },
  { id: 5, date: addDays(-40), amount: 650 },
  { id: 6, date: addDays(-70), amount: 1200 },
  { id: 7, date: addDays(-100), amount: 800 },
  { id: 8, date: addDays(-130), amount: 500 },
  { id: 9, date: addDays(-160), amount: 700 },
];