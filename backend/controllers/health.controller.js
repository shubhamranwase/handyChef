import { env } from "../config/env.js";

export function getHealthStatus(req, res) {
  res.json({
    status: "ok",
    service: "handyChef API",
    model: env.hfModel,
    configured: Boolean(env.hfApiKey),
    timestamp: new Date().toISOString(),
  });
}
