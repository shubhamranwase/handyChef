import { env } from "./config/env.js";

import dns from "dns";
if (process.env.DNS_SERVERS) {
  dns.setServers(process.env.DNS_SERVERS.split(",").map((s) => s.trim()));
}

import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet"
import connectToDb from "./config/db.js";

import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { apiRateLimiter } from "./middleware/rateLimiter.js";
import authRoutes from "./routes/authRoutes.js"
import cookbookRoutes from "./routes/cookbookRoutes.js"
import healthRoutes from "./routes/healthRoutes.js";
import recipeRoutes from "./routes/recipeRoutes.js";
import userRoutes from "./routes/userRoutes.js"

const requireEnv = ["mongodbURI", "jwtAccessKey", "jwtRefreshKey", "otpSecret"];
for (const key of requireEnv) {
  if (!env[key]) {
    console.error(`Missing required env config: ${key}`);
    process.exit(1);
  }
}

const app = express();

// Trust Render's reverse proxy so express-rate-limit uses the real client IP
app.set("trust proxy", 1);

function isOriginAllowed(origin) {
  const normalized = origin.replace(/\/+$/, "");
  if (env.allowedOrigins.includes(normalized)) {
    return true;
  }
  if (
    env.nodeEnv !== "production" &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)
  ) {
    return true;
  }
  return false;
}

app.use(helmet());
app.use(cookieParser());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || isOriginAllowed(origin)) {
        return callback(null, true);
      }
      const corsErr = new Error("Not allowed by CORS");
      corsErr.statusCode = 403;
      corsErr.publicMessage = "Origin not allowed by CORS policy.";
      return callback(corsErr);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => {
  res.json({
    name: "handyChef API",
    health: "/api/health",
  });
});

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/cookbook", cookbookRoutes);
app.use("/api/recipe", apiRateLimiter, recipeRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

connectToDb().then(() => {
  app.listen(env.port, () => {
    console.log(`handyChef backend listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
})

