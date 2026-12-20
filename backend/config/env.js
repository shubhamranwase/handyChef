import dotenv from "dotenv";

dotenv.config();

const rawOrigins = process.env.ALLOWED_ORIGINS || "http://localhost:5173";

export const env = {
  port: Number(process.env.PORT) || 3001,
  nodeEnv: process.env.NODE_ENV || "development",
  hfApiKey: process.env.HF_API_KEY || "",
  hfModel: process.env.HF_MODEL || "Qwen/Qwen2.5-72B-Instruct",
  allowedOrigins: rawOrigins
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean),
};
