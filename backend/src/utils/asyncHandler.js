// =====================================================================
// utils/asyncHandler.js  -  Express 4 does not catch errors thrown inside
// async functions. This wrapper forwards them to the error handler, so
// controllers can simply use async/await without try/catch everywhere.
// =====================================================================
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
