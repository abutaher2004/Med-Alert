// =====================================================================
// models/userModel.js  -  SQL for the "users" table.
// =====================================================================
import { pool } from "../config/db.js";

export const userModel = {
  async findById(id) {
    const { rows } = await pool.query("SELECT * FROM users WHERE user_id = $1", [id]);
    return rows[0] || null;
  },

  // Login is by email, and emails are compared case-insensitively
  async findByEmail(email) {
    const { rows } = await pool.query("SELECT * FROM users WHERE LOWER(email) = LOWER($1)", [email.trim()]);
    return rows[0] || null;
  },

  async count() {
    const { rows } = await pool.query("SELECT COUNT(*)::int AS n FROM users");
    return rows[0].n;
  },

  async create({ username, fullName, email, role, passwordHash, isDefault = 0 }) {
    const { rows } = await pool.query(
      `INSERT INTO users (username, full_name, email, role, password_hash, is_default)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING user_id`,
      [username, fullName, email, role, passwordHash, isDefault]
    );
    return rows[0].user_id;
  },

  async updateProfile(id, { fullName, email, phone }) {
    await pool.query("UPDATE users SET full_name = $1, email = $2, phone = $3 WHERE user_id = $4", [
      fullName, email, phone, id,
    ]);
    return this.findById(id);
  },

  // Saves a new password hash and clears any lock caused by wrong attempts
  async setPassword(id, passwordHash) {
    await pool.query(
      `UPDATE users
          SET password_hash = $1, is_default = 0, failed_attempts = 0, locked_until = NULL
        WHERE user_id = $2`,
      [passwordHash, id]
    );
  },

  // ----- login protection (wrong password counter + temporary lock) -----

  // Minutes left on a lock, or 0 if the account is not locked.
  // The time maths is done by PostgreSQL itself (LOCALTIMESTAMP) so clocks never disagree.
  async lockMinutesLeft(id) {
    const { rows } = await pool.query(
      `SELECT CEIL(EXTRACT(EPOCH FROM (locked_until - LOCALTIMESTAMP)) / 60) AS mins
         FROM users WHERE user_id = $1 AND locked_until > LOCALTIMESTAMP`,
      [id]
    );
    return rows[0] ? Number(rows[0].mins) : 0;
  },

  async resetFailures(id) {
    await pool.query("UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE user_id = $1", [id]);
  },

  // Adds 1 wrong attempt. If it reaches maxAttempts -> lock for lockMinutes.
  // Returns true when the account just got locked.
  async addFailure(id, maxAttempts, lockMinutes) {
    await pool.query("UPDATE users SET failed_attempts = failed_attempts + 1 WHERE user_id = $1", [id]);
    const user = await this.findById(id);
    if (user.failed_attempts >= maxAttempts) {
      await pool.query(
        `UPDATE users SET failed_attempts = 0, locked_until = LOCALTIMESTAMP + make_interval(mins => $1::int)
          WHERE user_id = $2`,
        [lockMinutes, id]
      );
      return true;
    }
    return false;
  },
};
