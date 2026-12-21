import userModel from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
    signAccessToken,
    signRefreshToken,
    setRefreshCookie,
    clearRefreshCookie,
} from "../utils/tokens.js";
import {
    isValidName,
    isValidEmail,
    isValidPhone,
    isStrongPassword,
    PASSWORD_RULE_MESSAGE,
    generateOtp,
    hashOtp,
    escapeHtml,
    serializeUser,
} from "../utils/authHelpers.js";
import { sendEmail } from "../utils/sendEmail.js";

const MAX_OTP_ATTEMPTS = 5;

// Counts a guess atomically, so parallel requests can't get past the attempt limit
const claimOtpAttempt = (userId, otpField, attemptsField) =>
    userModel.findOneAndUpdate(
        { _id: userId, [otpField]: { $ne: "" }, [attemptsField]: { $lt: MAX_OTP_ATTEMPTS } },
        { $inc: { [attemptsField]: 1 } },
        { returnDocument: "after" }
    );

// Shared helper so verifyPasswordResetOtp and forgotPassword stay DRY.
// Every failure returns the same response so it can't reveal whether an account exists.
const validateResetOtp = async (user, otp) => {
    const failure = { valid: false, status: 400, message: "Invalid or expired OTP. Request a new code." };
    if (!user) return failure;

    const claimed = await claimOtpAttempt(user._id, "resetOtp", "resetOtpAttempts");
    if (!claimed || claimed.resetOtpExpiredAt < Date.now() || claimed.resetOtp !== hashOtp(otp)) {
        return failure;
    }

    // A correct code doesn't use up an attempt (it is checked again when the password is set)
    await userModel.updateOne({ _id: user._id }, { $inc: { resetOtpAttempts: -1 } });
    return { valid: true };
};

export const Register = async (req, res) => {
    const { name, email, phone, password } = req.body;

    if (!isValidName(name)) {
        return res.status(400).json({
            success: false,
            message: "Name must be between 2 and 60 characters.",
        });
    }
    if (!isValidEmail(email)) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid email address.",
        });
    }
    if (!isStrongPassword(password)) {
        return res.status(400).json({
            success: false,
            message: PASSWORD_RULE_MESSAGE,
        });
    }
    if (phone !== undefined && phone !== "" && !isValidPhone(phone)) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid phone number.",
        });
    }

    try {
        const normalizedEmail = String(email).trim().toLowerCase();
        const normalizedPhone = phone ? String(phone).trim() : undefined;

        const conflictConditions = [{ email: normalizedEmail }];
        if (normalizedPhone) conflictConditions.push({ phone: normalizedPhone });

        const existingUser = await userModel.findOne({ $or: conflictConditions });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email or phone already exists.",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await userModel.create({
            name: String(name).trim(),
            email: normalizedEmail,
            ...(normalizedPhone ? { phone: normalizedPhone } : {}),
            password: hashedPassword,
        });

        const accessToken = signAccessToken(user._id);
        const refreshToken = signRefreshToken(user._id, user.tokenVersion);
        setRefreshCookie(res, refreshToken);

        sendEmail({
            to: user.email,
            subject: "Welcome!",
            html: `<h1>Welcome ${escapeHtml(user.name)}</h1><p>Your account has been created with ${escapeHtml(user.email)}.</p>`,
        }).catch((err) => console.error("Welcome email failed:", err.message));

        return res.status(201).json({
            success: true,
            message: "User registered successfully.",
            accessToken,
            userData: serializeUser(user),
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email or phone already exists.",
            });
        }
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};

export const Login = async (req, res) => {
    try {
        const { email, phone, password } = req.body;

        if (email && phone) {
            return res.status(400).json({
                success: false,
                message: "Provide either email or phone, not both.",
            });
        }

        if ((!email && !phone) || !password) {
            return res.status(400).json({
                success: false,
                message: "Email or phone and password are required.",
            });
        }

        if (
            (email !== undefined && typeof email !== "string") ||
            (phone !== undefined && typeof phone !== "string") ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid credential format.",
            });
        }

        const query = email
            ? { email: String(email).trim().toLowerCase() }
            : { phone: String(phone).trim() };

        const user = await userModel.findOne(query);
        const isPasswordMatch = user
            ? await bcrypt.compare(password, user.password)
            : false;

        if (!user || !isPasswordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials.",
            });
        }

        const accessToken = signAccessToken(user._id);
        const refreshToken = signRefreshToken(user._id, user.tokenVersion);
        setRefreshCookie(res, refreshToken);

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            accessToken,
            userData: serializeUser(user),
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};

// Validates cookie JWT, checks tokenVersion for global revocation, and rotates the refresh cookies
export const refreshAccessToken = async (req, res) => {
    const token = req.cookies.refreshToken;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized. Refresh token missing.",
        });
    }

    try {
        const decoded = jwt.verify(token, jwtRefreshKey, {
            algorithms: ["HS256"],
        });

        if (decoded.type !== "refresh" || !decoded.userId) {
            clearRefreshCookie(res);
            return res.status(401).json({
                success: false,
                message: "Unauthorized. Invalid refresh token.",
            });
        }

        const user = await userModel.findById(decoded.userId);
        if (!user || user.tokenVersion !== decoded.tokenVersion) {
            clearRefreshCookie(res);
            return res.status(401).json({
                success: false,
                message: "Session expired. Please log in again.",
            });
        }

        const newAccessToken = signAccessToken(user._id);
        const newRefreshToken = signRefreshToken(user._id, user.tokenVersion);
        setRefreshCookie(res, newRefreshToken);

        return res.status(200).json({
            success: true,
            accessToken: newAccessToken,
        });
    } catch (error) {
        clearRefreshCookie(res);
        return res.status(401).json({
            success: false,
            message: "Invalid or expired refresh token.",
        });
    }
};

// Intentionally omits authMiddleware so users with expired access tokens can still clear their refresh cookie
export const Logout = async (req, res) => {
    clearRefreshCookie(res);
    return res.status(200).json({
        success: true,
        message: "Logged out successfully.",
    });
};

// Email-only OTP flow (no SMS provider is wired; extend with Twilio/SNS if phone verification is needed)
export const sendVerifyOtp = async (req, res) => {
    try {
        const user = await userModel.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        if (user.isAccountVerified) {
            return res.status(400).json({
                success: false,
                message: "Account already verified.",
            });
        }

        const otp = generateOtp();
        user.verifyOtp = hashOtp(otp);
        user.verifyOtpExpiredAt = Date.now() + 5 * 60 * 1000;
        user.verifyOtpAttempts = 0;
        await user.save();

        await sendEmail({
            to: user.email,
            subject: "Email Verification OTP",
            html: `<h1>OTP Verification</h1>
            <p>Dear ${escapeHtml(user.name)},</p>
            <p>Your OTP for email verification is <strong>${otp}</strong>.</p>
            <p>This OTP is valid for 5 minutes.</p>`,
            devNote: `Verify OTP: ${otp}`,
        });

        return res.status(200).json({
            success: true,
            message: "OTP sent successfully.",
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};

export const verifyEmail = async (req, res) => {
    const { otp } = req.body;
    if (typeof otp !== "string" || !otp.trim()) {
        return res.status(400).json({
            success: false,
            message: "OTP is required.",
        });
    }

    try {
        const user = await userModel.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        if (!user.verifyOtp) {
            return res.status(400).json({
                success: false,
                message: "No active verification OTP. Request a new code.",
            });
        }

        if (user.verifyOtpExpiredAt < Date.now()) {
            user.verifyOtp = "";
            user.verifyOtpExpiredAt = 0;
            user.verifyOtpAttempts = 0;
            await user.save();
            return res.status(400).json({
                success: false,
                message: "OTP expired. Request a new code.",
            });
        }

        const claimed = await claimOtpAttempt(user._id, "verifyOtp", "verifyOtpAttempts");
        if (!claimed) {
            return res.status(429).json({
                success: false,
                message: "Too many invalid OTP attempts. Request a new code.",
            });
        }
        if (claimed.verifyOtp !== hashOtp(otp)) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP.",
            });
        }

        user.isAccountVerified = true;
        user.verifyOtp = "";
        user.verifyOtpExpiredAt = 0;
        user.verifyOtpAttempts = 0;
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Email verified successfully.",
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};

// Email-only OTP flow (no SMS provider is wired; extend with Twilio/SNS if phone verification is needed)
export const sendResetOtp = async (req, res) => {
    const { email } = req.body;
    if (!email || !isValidEmail(email)) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid email address.",
        });
    }

    try {
        const user = await userModel.findOne({ email: String(email).trim().toLowerCase() });
        // Always return 200 to prevent account/email enumeration
        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If an account exists for that email, an OTP has been sent.",
            });
        }

        const otp = generateOtp();
        user.resetOtp = hashOtp(otp);
        user.resetOtpExpiredAt = Date.now() + 5 * 60 * 1000;
        user.resetOtpAttempts = 0;
        await user.save();

        sendEmail({
            to: user.email,
            subject: "Password Reset OTP",
            html: `<h1>Reset Your Password</h1>
            <p>Dear ${escapeHtml(user.name)},</p>
            <p>Your OTP for resetting your password is <strong>${otp}</strong>.</p>
            <p>This OTP is valid for 5 minutes.</p>`,
            devNote: `Reset OTP: ${otp}`,
        }).catch((err) => console.error("Reset OTP email failed:", err.message));

        return res.status(200).json({
            success: true,
            message: "If an account exists for that email, an OTP has been sent.",
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};

export const verifyPasswordResetOtp = async (req, res) => {
    const { email, otp } = req.body;

    if (typeof email !== "string" || typeof otp !== "string" || !email.trim() || !otp.trim()) {
        return res.status(400).json({
            success: false,
            message: "Email and OTP are required.",
        });
    }

    try {
        const user = await userModel.findOne({ email: String(email).trim().toLowerCase() });
        const result = await validateResetOtp(user, otp);

        if (!result.valid) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        return res.status(200).json({
            success: true,
            message: "OTP verified successfully.",
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};

export const forgotPassword = async (req, res) => {
    const { email, otp, newPassword } = req.body;

    if (typeof email !== "string" || typeof otp !== "string" || !email.trim() || !otp.trim() || !newPassword) {
        return res.status(400).json({
            success: false,
            message: "Email, OTP, and new password are required.",
        });
    }

    if (!isStrongPassword(newPassword)) {
        return res.status(400).json({
            success: false,
            message: PASSWORD_RULE_MESSAGE,
        });
    }

    try {
        const user = await userModel.findOne({ email: String(email).trim().toLowerCase() });
        const result = await validateResetOtp(user, otp);

        if (!result.valid) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.resetOtp = "";
        user.resetOtpExpiredAt = 0;
        user.resetOtpAttempts = 0;
        user.tokenVersion += 1; // Revoke all active refresh sessions
        await user.save();

        sendEmail({
            to: user.email,
            subject: "Security Alert: Password Changed",
            html: `<h1>Your Password Was Changed</h1>
            <p>Dear ${escapeHtml(user.name)},</p>
            <p>The password for your account (${escapeHtml(user.email)}) was recently reset.</p>
            <p>If you did not make this change, please contact support immediately.</p>`,
        }).catch((err) => console.error("Security alert email failed:", err.message));

        return res.status(200).json({
            success: true,
            message: "Password reset successfully.",
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};

export const resetPassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== "string" || !currentPassword || !newPassword) {
        return res.status(400).json({
            success: false,
            message: "Current and new password are required.",
        });
    }

    if (!isStrongPassword(newPassword)) {
        return res.status(400).json({
            success: false,
            message: PASSWORD_RULE_MESSAGE,
        });
    }

    try {
        const user = await userModel.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        const isPasswordMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isPasswordMatch) {
            return res.status(400).json({
                success: false,
                message: "Incorrect current password.",
            });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.tokenVersion += 1; // Invalidate older sessions
        await user.save();

        const accessToken = signAccessToken(user._id);
        const refreshToken = signRefreshToken(user._id, user.tokenVersion);
        setRefreshCookie(res, refreshToken);

        sendEmail({
            to: user.email,
            subject: "Security Alert: Password Changed",
            html: `<h1>Your Password Was Changed</h1>
            <p>Dear ${escapeHtml(user.name)},</p>
            <p>The password for your account (${escapeHtml(user.email)}) was recently changed.</p>`,
        }).catch((err) => console.error("Security alert email failed:", err.message));

        return res.status(200).json({
            success: true,
            message: "Password updated successfully.",
            accessToken,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};