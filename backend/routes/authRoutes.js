import express from "express";
import {
    Login,
    Logout,
    Register,
    refreshAccessToken,
    forgotPassword,
    sendResetOtp,
    sendVerifyOtp,
    verifyEmail,
    resetPassword,
    verifyPasswordResetOtp,
} from "../controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { authLimiter, refreshLimiter, otpLimiter } from "../middleware/rateLimiter.js";
import { requireCustomHeader } from "../middleware/csrfMiddleware.js";

const authRouter = express.Router();

// Public session & credential routes (/refresh & /logout authenticate via HttpOnly cookie + CSRF header, not Bearer token)

authRouter.post("/register", authLimiter, Register);
authRouter.post("/login", authLimiter, Login);
authRouter.post("/refresh", requireCustomHeader, refreshLimiter, refreshAccessToken);
authRouter.post("/logout", requireCustomHeader, Logout);

authRouter.post("/send-verify-otp", authMiddleware, otpLimiter, sendVerifyOtp);
authRouter.post("/verify-email", authMiddleware, otpLimiter, verifyEmail);
authRouter.post("/send-reset-otp", otpLimiter, sendResetOtp);
authRouter.post("/verify-reset-otp", otpLimiter, verifyPasswordResetOtp);
authRouter.post("/forgot-password", otpLimiter, forgotPassword);
authRouter.post("/reset-password", authMiddleware, authLimiter, resetPassword);

export default authRouter;