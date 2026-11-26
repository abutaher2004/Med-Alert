// =====================================================================
// routes/saleRoutes.js  -  /api/sales/...   (login required)
// =====================================================================
import { Router } from "express";
import { asyncHandler as wrap } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import * as sale from "../controllers/saleController.js";

const router = Router();
router.use(requireAuth);

router.get("/", wrap(sale.list));
router.post("/", wrap(sale.create));

export default router;
