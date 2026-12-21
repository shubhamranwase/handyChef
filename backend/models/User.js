import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Optional unique contact & login identifier (not verified via SMS; account verification is email-only)
    phone: { type: String, trim: true, unique: true, sparse: true },
    password: { type: String, required: true },
    userImage: { type: String, default: "" },
    verifyOtp: { type: String, default: "" },
    verifyOtpExpiredAt: { type: Number, default: 0 },
    // Email verification state (OTP verification & password reset are email-only via Nodemailer)
    isAccountVerified: { type: Boolean, default: false },
    resetOtp: { type: String, default: "" },
    resetOtpExpiredAt: { type: Number, default: 0 },
    verifyOtpAttempts: { type: Number, default: 0 },
    resetOtpAttempts: { type: Number, default: 0 },
    tokenVersion: { type: Number, default: 0 }
}, { timestamps: true })

const userModel = mongoose.models.User || mongoose.model("User", userSchema);
export default userModel;