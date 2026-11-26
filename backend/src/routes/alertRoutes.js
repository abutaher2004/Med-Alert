// =====================================================================
// routes/alertRoutes.js  -  /api/alerts   (login required)
// =====================================================================
import { Router } from "express";
import { asyncHandler as wrap } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import * as alerts from "../controllers/alertController.js";

const router = Router();
router.get("/", requireAuth, wrap(alerts.list));

export default router;
