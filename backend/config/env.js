import dotenv from "dotenv";

dotenv.config();

const rawOrigins = process.env.ALLOWED_ORIGINS || "http://localhost:5173";

export const env = {
  port: Number(process.env.PORT) || 3001,
  nodeEnv: process.env.NODE_ENV || "development",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  mongodbURI: process.env.MONGODB_URI,
  jwtAccessKey: process.env.JWT_SECRET_ACCESS_KEY,
  jwtRefreshKey: process.env.JWT_SECRET_REFRESH_KEY,
  otpSecret: process.env.OTP_SECRET,
  allowedOrigins: rawOrigins
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean),
};
