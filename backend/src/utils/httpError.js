// =====================================================================
// utils/httpError.js  -  an Error that carries an HTTP status code.
// Throw it anywhere:   throw new HttpError(404, "Medicine not found");
// The error handler (middleware/errorHandler.js) turns it into JSON.
// =====================================================================
export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra; // optional extra JSON fields, e.g. { locked: true }
  }
}
