import { env } from "../config/env.js";

export function getHealthStatus(req, res) {
  res.json({
    status: "ok",
    service: "handyChef API",
    model: env.geminiModel,
    configured: Boolean(env.geminiApiKey),
    timestamp: new Date().toISOString(),
  });
}
