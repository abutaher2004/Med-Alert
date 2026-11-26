// =====================================================================
// routes/accountRoutes.js  -  /api/account/...   (login required)
// =====================================================================
import { Router } from "express";
import { asyncHandler as wrap } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import * as account from "../controllers/accountController.js";

const router = Router();
router.use(requireAuth);

router.put("/profile", wrap(account.updateProfile));
router.put("/password", wrap(account.changePassword));

export default router;
