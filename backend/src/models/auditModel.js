// =====================================================================
// models/auditModel.js  -  SQL for the "audit_log" table
// (who did what, when). Keeps only the newest 300 rows, like the old app.
// =====================================================================
import { pool } from "../config/db.js";

const KEEP = 300;

export const auditModel = {
  async add(userName, action, detail = "") {
    await pool.query("INSERT INTO audit_log (user_name, action, detail) VALUES ($1, $2, $3)", [
      userName || "system", String(action).slice(0, 100), String(detail || "").slice(0, 255),
    ]);
    // Trim old rows
    await pool.query(
      `DELETE FROM audit_log WHERE audit_id NOT IN
         (SELECT audit_id FROM audit_log ORDER BY audit_id DESC LIMIT $1)`,
      [KEEP]
    );
  },

  // Column aliases rename the DB columns to the names the React table uses
  async list() {
    const { rows } = await pool.query(
      `SELECT audit_id AS id, created_at AS "time", user_name AS "user", action, detail
         FROM audit_log ORDER BY audit_id DESC`
    );
    return rows;
  },

  async clear() {
    await pool.query("DELETE FROM audit_log");
  },
};
