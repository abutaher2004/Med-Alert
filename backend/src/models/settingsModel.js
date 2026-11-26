// =====================================================================
// models/settingsModel.js  -  reads / writes the "settings" table.
//
// The table stores everything as text key/value pairs (e.g. gst_rate = 18).
// This file converts between those rows and the objects the React app uses
// (e.g. { gstRate: 18 }).
// =====================================================================
import { pool } from "../config/db.js";

// camelCase name used by React  ->  snake_case key in the table, + value type
const SECURITY_KEYS = {
  sessionTimeout: ["session_timeout", "number"],
  minLength:      ["min_length", "number"],
  requireNumber:  ["require_number", "bool"],
  requireUpper:   ["require_upper", "bool"],
  requireSymbol:  ["require_symbol", "bool"],
  maxAttempts:    ["max_attempts", "number"],
  lockMinutes:    ["lock_minutes", "number"],
};

const SHOP_KEYS = {
  pharmacyName:  ["pharmacy_name", "text"],
  tagline:       ["tagline", "text"],
  gstRate:       ["gst_rate", "number"],
  lowStockLimit: ["low_stock_limit", "number"],
  expiryDays:    ["expiry_days", "number"],
  footer1:       ["footer1", "text"],
  footer2:       ["footer2", "text"],
};

const convert = (raw, type) =>
  type === "number" ? Number(raw) : type === "bool" ? raw === "1" : String(raw);

// Read all rows, then pick out the keys of one group
async function readGroup(map) {
  const { rows } = await pool.query("SELECT setting_key, setting_value FROM settings");
  const byKey = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
  const result = {};
  for (const [name, [key, type]] of Object.entries(map)) {
    if (byKey[key] !== undefined) result[name] = convert(byKey[key], type);
  }
  return result;
}

export const settingsModel = {
  getSecurity: () => readGroup(SECURITY_KEYS),
  getShop: () => readGroup(SHOP_KEYS),

  // patch = { minLength: 10 } ... only known security keys are saved
  async saveSecurity(patch) {
    for (const [name, value] of Object.entries(patch)) {
      const entry = SECURITY_KEYS[name];
      if (!entry) continue; // ignore anything we do not know
      const [key, type] = entry;
      const text = type === "bool" ? (value ? "1" : "0") : String(value);
      // "upsert": insert, or update if the key already exists
      await pool.query(
        `INSERT INTO settings (setting_key, setting_value) VALUES ($1, $2)
         ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value`,
        [key, text]
      );
    }
    return readGroup(SECURITY_KEYS);
  },
};
