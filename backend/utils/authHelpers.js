import { env } from "./config/env.js";
import crypto from "crypto";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 8-72 chars (bcrypt truncates >72 bytes), upper, lower, digit, any special char, no spaces
// Keep in sync with frontend/src/utils/validation.js (72-char cap matches bcryptjs limit)
export const PASSWORD_REGEX =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,72}$/;

export const PASSWORD_RULE_MESSAGE =
    "Password must be 8-72 characters (no spaces) and include uppercase, lowercase, a number, and a special character.";

// Validates common phone formats as entered (stored trimmed, not E.164-normalized)
export const PHONE_REGEX = /^\+?[0-9\s\-()]{7,20}$/;

export const isValidName = (name) =>
    typeof name === "string" && name.trim().length >= 2 && name.trim().length <= 60;

export const isValidEmail = (email) =>
    typeof email === "string" && EMAIL_REGEX.test(email.trim());

export const isStrongPassword = (password) =>
    typeof password === "string" && PASSWORD_REGEX.test(password);

export const isValidPhone = (phone) =>
    typeof phone === "string" && PHONE_REGEX.test(phone.trim());

export const generateOtp = () => String(crypto.randomInt(100000, 1000000));

// Store HMAC-SHA256 hash of OTP in DB so raw OTPs aren't exposed if the DB is read
export const hashOtp = (otp) =>
    crypto
        .createHmac("sha256", env.otpSecret)
        .update(String(otp).trim())
        .digest("hex");

export const escapeHtml = (str = "") =>
    String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

// Whitelist public user fields returned to the client—update here when adding new User schema fields
export const serializeUser = (user) => ({
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    userImage: user.userImage,
    isAccountVerified: user.isAccountVerified,
});