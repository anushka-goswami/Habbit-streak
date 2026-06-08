import { Router } from "express";
import { confirmOtp, login, register, requestOtp } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/otp/request", requireAuth, requestOtp);
router.post("/otp/verify", requireAuth, confirmOtp);

export default router;
