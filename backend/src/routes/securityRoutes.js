// =====================================================================
// routes/securityRoutes.js  -  /api/security/...   (ADMIN only)
// Login history + audit log
// =====================================================================
import { Router } from "express";
import { asyncHandler as wrap } from "../utils/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as security from "../controllers/securityController.js";

const router = Router();
router.use(requireAuth);

// Any logged-in user may ADD an audit line about their own browser actions
router.post("/audit", wrap(security.addAudit));

// Reading / clearing the logs is for admins only
router.use(requireRole("ADMIN"));
router.get("/login-history", wrap(security.getLoginHistory));
router.delete("/login-history", wrap(security.clearLoginHistory));
router.get("/audit", wrap(security.getAudit));
router.delete("/audit", wrap(security.clearAudit));

export default router;
