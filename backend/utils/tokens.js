import { env } from "../config/env.js"
import jwt from "jsonwebtoken";

const isProd = () => env.nodeEnv === "production";

/**
 * Short-lived stateless access token sent via `Authorization: Bearer <token>`.
 * Tagged with `type: "access"` so refresh tokens cannot be accepted as access tokens.
 */
export const signAccessToken = (userId) => {
    return jwt.sign(
        { userId, type: "access" },
        env.jwtAccessKey,
        { expiresIn: "15m", algorithm: "HS256" }
    );
};

/**
 * Long-lived refresh token stored in an HttpOnly cookie.
 * `tokenVersion` allows instant global session invalidation on password reset/change.
 */
export const signRefreshToken = (userId, tokenVersion = 0) => {
    return jwt.sign(
        { userId, tokenVersion, type: "refresh" },
        env.jwtRefreshKey,
        { expiresIn: "7d", algorithm: "HS256" }
    );
};

// Scoped to /api/auth so the refresh cookie is only transmitted on /refresh and /logout.
// Cross-domain prod (e.g., Vercel + Render) requires HTTPS + SameSite=None; Secure.
const getRefreshCookieOptions = () => ({
    httpOnly: true,
    secure: isProd(),
    sameSite: isProd() ? "none" : "lax",
    path: "/api/auth",
});

export const setRefreshCookie = (res, refreshToken) => {
    res.cookie("refreshToken", refreshToken, {
        ...getRefreshCookieOptions(),
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
};

export const clearRefreshCookie = (res) => {
    res.clearCookie("refreshToken", getRefreshCookieOptions());
};