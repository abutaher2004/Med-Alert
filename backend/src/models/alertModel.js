// =====================================================================
// models/alertModel.js  -  reads the two alert VIEWS from the database
// (stock_alerts and expiry_alerts, see database/03_views.sql).
// =====================================================================
import { pool } from "../config/db.js";

export const alertModel = {
  async stock() {
    const { rows } = await pool.query("SELECT * FROM stock_alerts ORDER BY stock_quantity, name");
    return rows;
  },
  async expiry() {
    const { rows } = await pool.query("SELECT * FROM expiry_alerts ORDER BY days_left, name");
    return rows;
  },
};
