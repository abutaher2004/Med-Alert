// =====================================================================
// models/loginHistoryModel.js  -  SQL for the "login_history" table.
// Keeps only the newest 50 attempts, like the old app.
// =====================================================================
import { pool } from "../config/db.js";

const KEEP = 50;

export const loginHistoryModel = {
  async add(emailTried, success, device) {
    await pool.query("INSERT INTO login_history (email_tried, success, device) VALUES ($1, $2, $3)", [
      String(emailTried).trim().slice(0, 150) || "(empty)", success ? 1 : 0, device,
    ]);
    await pool.query(
      `DELETE FROM login_history WHERE history_id NOT IN
         (SELECT history_id FROM login_history ORDER BY history_id DESC LIMIT $1)`,
      [KEEP]
    );
  },

  async list() {
    const { rows } = await pool.query(
      `SELECT history_id AS id, attempted_at AS "time", email_tried AS username,
              success = 1 AS success, device
         FROM login_history ORDER BY history_id DESC`
    );
    return rows.map((r) => ({ ...r, success: Boolean(r.success) }));
  },

  async clear() {
    await pool.query("DELETE FROM login_history");
  },
};
