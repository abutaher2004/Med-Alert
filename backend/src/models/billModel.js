// =====================================================================
// models/billModel.js  -  SQL for "bills" (the invoice) and "sales"
// (one row per medicine on that invoice).
//
// A bill = 1 row in `bills` + several rows in `sales`.
// Creating one touches 3 tables, so it runs inside a TRANSACTION:
// either everything is saved, or (if any step fails, e.g. not enough
// stock) nothing is - no half-made bills, no wrong stock.
// =====================================================================
import { pool } from "../config/db.js";
import { HttpError } from "../utils/httpError.js";

// Turn DB rows into the shape the React app expects:
//   { id, bill, customer, date, amount, subtotal, gst, total, items:[{id,name,qty,price,buy}] }
const shapeBill = (b, items) => ({
  id: b.bill_id,
  bill: b.bill_no,
  customer: b.customer_name,
  date: b.date,
  amount: b.total_amount,
  subtotal: b.subtotal,
  gst: b.gst_amount,
  total: b.total_amount,
  items,
});

const BILL_COLUMNS = `b.bill_id, b.bill_no, b.customer_name, b.subtotal, b.gst_amount,
                      b.total_amount, TO_CHAR(b.created_at, 'YYYY-MM-DD') AS "date"`;

// The items of bills, joined with medicines to get code + name.
// (Soft-deleted medicines are still joined, so old bills stay complete.)
const ITEMS_SQL = `
  SELECT s.bill_id, m.code AS id, m.name, s.quantity AS qty,
         s.unit_price AS price, s.unit_cost AS buy
    FROM sales s
    JOIN medicines m ON m.medicine_id = s.medicine_id`;

export const billModel = {
  // ---------- all bills with their items (oldest first, like the old app) ----------
  async listAll() {
    const { rows: bills } = await pool.query(
      `SELECT ${BILL_COLUMNS} FROM bills b ORDER BY b.created_at, b.bill_id`
    );
    const { rows: items } = await pool.query(`${ITEMS_SQL} WHERE s.bill_id IS NOT NULL ORDER BY s.sale_id`);

    // group items by bill_id
    const byBill = new Map();
    for (const it of items) {
      const { bill_id, ...rest } = it;
      if (!byBill.has(bill_id)) byBill.set(bill_id, []);
      byBill.get(bill_id).push(rest);
    }
    return bills.map((b) => shapeBill(b, byBill.get(b.bill_id) || []));
  },

  // ---------- create a bill (transaction) ----------
  // items = [{ id: "MED003", qty: 2 }, ...]    gstRate = 18
  async create({ userId, customer, items, gstRate }) {
    const conn = await pool.connect();
    try {
      await conn.query("BEGIN");

      // 1. Next bill number for today: PH-YYYYMMDD-0001, 0002 ...
      const { rows: [{ prefix }] } = await conn.query(
        "SELECT 'PH-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '-' AS prefix"
      );
      // Lock on today's prefix so two bills made at the same moment cannot get
      // the same number (PostgreSQL does not allow FOR UPDATE with COUNT(*)).
      await conn.query("SELECT pg_advisory_xact_lock(hashtext($1))", [prefix]);
      const { rows: [{ n }] } = await conn.query(
        "SELECT COUNT(*)::int AS n FROM bills WHERE bill_no LIKE $1",
        [prefix + "%"]
      );
      const billNo = prefix + String(n + 1).padStart(4, "0");

      // 2. The bill itself (totals are filled in at step 4)
      const { rows: [{ bill_id: billId }] } = await conn.query(
        "INSERT INTO bills (bill_no, customer_name, user_id) VALUES ($1, $2, $3) RETURNING bill_id",
        [billNo, customer, userId]
      );

      // 3. One `sales` row per medicine. The TRIGGERS now run for each row:
      //      before_sale_insert -> checks stock / expiry, copies the price
      //      after_sale_insert  -> subtracts the quantity from stock
      for (const item of items) {
        const { rows: found } = await conn.query(
          "SELECT medicine_id FROM medicines WHERE code = $1 AND is_deleted = 0",
          [item.id]
        );
        if (!found.length) throw new HttpError(400, `Medicine ${item.id} was not found.`);
        await conn.query("INSERT INTO sales (bill_id, medicine_id, quantity) VALUES ($1, $2, $3)", [
          billId, found[0].medicine_id, item.qty,
        ]);
      }

      // 4. Work out the totals from the saved sale rows (prices come from the DB,
      //    never from the browser, so nobody can send a fake price).
      //    PostgreSQL's UPDATE reads the OLD row for every SET, so the subtotal
      //    and GST are worked out first and the total is built from them.
      await conn.query(
        `UPDATE bills b
            SET subtotal     = t.sub,
                gst_amount   = t.gst,
                total_amount = t.sub + t.gst
           FROM (SELECT x.sub, ROUND(x.sub * $2::numeric / 100, 2) AS gst
                   FROM (SELECT SUM(quantity * unit_price) AS sub
                           FROM sales WHERE bill_id = $1) x) t
          WHERE b.bill_id = $1`,
        [billId, gstRate]
      );

      await conn.query("COMMIT");

      // 5. Read the finished bill back and return it
      const { rows: [bill] } = await pool.query(`SELECT ${BILL_COLUMNS} FROM bills b WHERE b.bill_id = $1`, [billId]);
      const { rows: billItems } = await pool.query(`${ITEMS_SQL} WHERE s.bill_id = $1 ORDER BY s.sale_id`, [billId]);
      return shapeBill(bill, billItems.map(({ bill_id, ...rest }) => rest)); // eslint-disable-line no-unused-vars
    } catch (err) {
      await conn.query("ROLLBACK").catch(() => {}); // undo everything: no bill, no stock change
      throw err;
    } finally {
      conn.release(); // always give the connection back to the pool
    }
  },
};
