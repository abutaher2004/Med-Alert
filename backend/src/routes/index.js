// =====================================================================
// routes/index.js  -  puts every route file under its /api/... prefix.
// This single file is the "table of contents" of the whole API.
// =====================================================================
import { Router } from "express";
import { checkDatabase } from "../config/db.js";
import { asyncHandler as wrap } from "../utils/asyncHandler.js";

import authRoutes from "./authRoutes.js";
import medicineRoutes from "./medicineRoutes.js";
import saleRoutes from "./saleRoutes.js";
import alertRoutes from "./alertRoutes.js";
import accountRoutes from "./accountRoutes.js";
import settingsRoutes from "./settingsRoutes.js";
import securityRoutes from "./securityRoutes.js";

const router = Router();

// Quick test: open http://localhost:5000/api/health in the browser
router.get("/health", wrap(async (req, res) => {
  res.json({ ok: true, database: (await checkDatabase()) ? "connected" : "down" });
}));

router.use("/auth", authRoutes);
router.use("/medicines", medicineRoutes);
router.use("/sales", saleRoutes);
router.use("/alerts", alertRoutes);
router.use("/account", accountRoutes);
router.use("/settings", settingsRoutes);
router.use("/security", securityRoutes);

export default router;
