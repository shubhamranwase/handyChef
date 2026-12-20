import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { apiRateLimiter } from "./middleware/rateLimiter.js";
import healthRoutes from "./routes/health.routes.js";
import recipeRoutes from "./routes/recipe.routes.js";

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
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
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
app.use("/api/recipe", apiRateLimiter, recipeRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(
    `handyChef backend listening on http://localhost:${env.port} (${env.nodeEnv})`
  );
});
