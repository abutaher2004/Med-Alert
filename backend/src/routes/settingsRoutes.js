// =====================================================================
// routes/settingsRoutes.js  -  /api/settings/...
// =====================================================================
import { Router } from "express";
import { asyncHandler as wrap } from "../utils/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as settings from "../controllers/settingsController.js";

const router = Router();

router.get("/security", wrap(settings.getSecurity));                                   // public (password rules)
router.put("/security", requireAuth, requireRole("ADMIN"), wrap(settings.saveSecurity)); // admin only
router.get("/shop", requireAuth, wrap(settings.getShop));

export default router;
