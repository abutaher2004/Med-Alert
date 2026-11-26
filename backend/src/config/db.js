// =====================================================================
// config/db.js  -  ONE shared PostgreSQL connection pool for the whole app.
//
// A "pool" keeps a few connections open and hands them out per query,
// which is faster than opening a new connection for every request.
// =====================================================================
import pg from "pg";
import { env } from "./env.js";

// ---------------------------------------------------------------------
// Make PostgreSQL values look exactly like the MySQL ones did, so the
// models, controllers and the React app do not need to change:
//   DATE      -> plain text "2026-10-29" (no timezone shifting)
//   NUMERIC   -> JS number (prices), not text
//   BIGINT    -> JS number (COUNT / SUM results), not text
// TIMESTAMP columns stay JS Dates, which become ISO strings in the JSON.
// ---------------------------------------------------------------------
pg.types.setTypeParser(1082, (v) => v);          // DATE
pg.types.setTypeParser(1700, (v) => parseFloat(v)); // NUMERIC / DECIMAL
pg.types.setTypeParser(20,   (v) => parseInt(v, 10)); // BIGINT

export const pool = new pg.Pool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  ssl: { rejectUnauthorized: false },
  max: 10,
});

// Every new connection uses this computer's timezone, so the TIMESTAMP
// values saved by the database and the ones read by Node agree.
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
pool.on("connect", (client) => {
  client.query(`SET TIME ZONE '${TZ}'`).catch(() => {});
});

// A pool error on an idle connection must not crash the server
pool.on("error", (err) => console.error("[db] idle connection error:", err.message));

// Used at start-up and by /api/health to prove the database is reachable
export async function checkDatabase() {
  const { rows } = await pool.query("SELECT 1 AS ok");
  return rows[0].ok === 1;
}