// =====================================================================
// routes/medicineRoutes.js  -  /api/medicines/...   (login required)
// =====================================================================
import { Router } from "express";
import { asyncHandler as wrap } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import * as med from "../controllers/medicineController.js";

const router = Router();
router.use(requireAuth); // every route below needs a logged-in user

router.get("/", wrap(med.list));
router.post("/", wrap(med.create));
router.put("/:code", wrap(med.update));
router.delete("/:code", wrap(med.remove));
router.post("/:code/restore", wrap(med.restore));

export default router;
