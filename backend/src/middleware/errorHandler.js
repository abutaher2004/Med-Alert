// =====================================================================
// middleware/errorHandler.js  -  the ONE place where errors become JSON.
//
// Includes the bridge to your database triggers: when a trigger runs
//   SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Not enough stock ...'
// (PostgreSQL: RAISE EXCEPTION '...' USING ERRCODE = '45000')
// PostgreSQL sends it to Node as an error with code "45000", and we pass
// the message straight to the user.
// =====================================================================
import { HttpError } from "../utils/httpError.js";

export function notFound(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // 1. Errors we threw on purpose
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...err.extra });
  }

  // 2. Rule violations raised by our SQL triggers (see database/02_triggers.sql)
  if (err.code === "45000") {
    return res.status(400).json({ error: err.message });
  }

  // 3. Other database problems we can explain nicely
  if (err.code === "23505"            /* unique_violation */) {
    return res.status(409).json({ error: "That value already exists (duplicate)." });
  }
  if (err.code === "23514"            /* check_violation */) {
    return res.status(400).json({ error: "A value is not allowed (stock or price cannot go below zero)." });
  }
  if (err.code === "23503"            /* foreign_key_violation */) {
    return res.status(400).json({ error: "A related record (category / supplier) does not exist." });
  }
  if (err.code === "ECONNREFUSED" || err.code === "57P01" || err.code === "08006") {
    return res.status(503).json({ error: "Database is not reachable. Is PostgreSQL running?" });
  }

  // 4. Anything else is a bug: log it, but do not leak details to the browser
  console.error("[error]", err);
  res.status(500).json({ error: "Something went wrong on the server." });
}
