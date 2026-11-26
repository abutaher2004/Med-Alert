// =====================================================================
// middleware/auth.js  -  "who is calling?"
//
// The React app sends   Authorization: Bearer <token>   with every request.
// requireAuth checks the token AND re-reads the user from the database, so
// a disabled or deleted account is locked out immediately (the old React
// app did this check on every page change).
// =====================================================================
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { userModel } from "../models/userModel.js";

export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Please log in first.");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, "Your session has expired. Please log in again.");
  }

  const user = await userModel.findById(payload.uid);
  if (!user || !user.is_active) throw new HttpError(401, "Your account is no longer active.");

  req.user = user; // controllers can now use req.user.user_id, req.user.username ...
  next();
});

// Only let certain roles through, e.g. router.use(requireRole("ADMIN"))
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return next(new HttpError(403, "You are not allowed to do this."));
  next();
};
