// =====================================================================
// models/medicineModel.js  -  SQL for the "medicines" table.
//
// IMPORTANT: the SELECT uses "AS" to rename database columns to the names
// the React app already uses. That is how the frontend keeps working
// without changes:
//     code -> id,  category_name -> category,  batch_no -> batch,
//     mfg_date -> mfg,  expiry_date -> expiry,  buy_price -> buy,
//     sell_price -> sell,  stock_quantity -> qty
// =====================================================================
import { pool } from "../config/db.js";

// Shared by every query below: the medicine + its category name
const SELECT_MEDICINE = `
  SELECT m.code            AS id,
         m.name,
         c.category_name   AS category,
         m.company,
         m.batch_no        AS batch,
         m.mfg_date        AS mfg,
         m.expiry_date     AS expiry,
         m.buy_price       AS buy,
         m.sell_price      AS sell,
         m.stock_quantity  AS qty,
         m.rack
    FROM medicines m
    JOIN categories c ON c.category_id = m.category_id`;

export const medicineModel = {
  async listAll() {
    const { rows } = await pool.query(`${SELECT_MEDICINE} WHERE m.is_deleted = 0 ORDER BY m.medicine_id`);
    return rows;
  },

  // is_deleted rows are included only when includeDeleted = true (for restore)
  async findByCode(code, includeDeleted = false) {
    const { rows } = await pool.query(
      `${SELECT_MEDICINE} WHERE m.code = $1 ${includeDeleted ? "" : "AND m.is_deleted = 0"}`,
      [code]
    );
    return rows[0] || null;
  },

  // Returns false if the category name does not exist
  async categoryExists(name) {
    const { rows } = await pool.query("SELECT 1 FROM categories WHERE category_name = $1", [name]);
    return rows.length > 0;
  },

  async insert(m) {
    await pool.query(
      `INSERT INTO medicines
         (code, name, category_id, company, batch_no, mfg_date, expiry_date,
          buy_price, sell_price, stock_quantity, rack)
       VALUES ($1, $2, (SELECT category_id FROM categories WHERE category_name = $3),
               $4, $5, $6, $7, $8, $9, $10, $11)`,
      [m.id, m.name, m.category, m.company, m.batch, m.mfg, m.expiry, m.buy, m.sell, m.qty, m.rack]
    );
    return this.findByCode(m.id);
  },

  // The medicine ID (code) is never changed by an edit
  async update(code, m) {
    await pool.query(
      `UPDATE medicines
          SET name = $1,
              category_id = (SELECT category_id FROM categories WHERE category_name = $2),
              company = $3, batch_no = $4, mfg_date = $5, expiry_date = $6,
              buy_price = $7, sell_price = $8, stock_quantity = $9, rack = $10
        WHERE code = $11 AND is_deleted = 0`,
      [m.name, m.category, m.company, m.batch, m.mfg, m.expiry, m.buy, m.sell, m.qty, m.rack, code]
    );
    return this.findByCode(code);
  },

  // "Delete" only hides the row (is_deleted = 1). Old bills keep pointing at
  // it, and "Undo Delete" can bring it back.
  async softDelete(code) {
    const res = await pool.query("UPDATE medicines SET is_deleted = 1 WHERE code = $1 AND is_deleted = 0", [code]);
    return res.rowCount > 0;
  },

  async restore(code) {
    const res = await pool.query("UPDATE medicines SET is_deleted = 0 WHERE code = $1 AND is_deleted = 1", [code]);
    return res.rowCount > 0;
  },
};
