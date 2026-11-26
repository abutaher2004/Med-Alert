// =====================================================================
// routes/authRoutes.js  -  URL map for /api/auth/...
// A route file only says "this URL + method -> this controller function".
// =====================================================================
import { Router } from "express";
import { asyncHandler as wrap } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import * as auth from "../controllers/authController.js";

const router = Router();

router.post("/login", wrap(auth.login));                       // public
router.post("/forgot-password", wrap(auth.forgotPassword));    // public
router.post("/logout", requireAuth, wrap(auth.logout));
router.get("/me", requireAuth, wrap(auth.me));

export default router;
