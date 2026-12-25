/**
 * Protects private routes by validating the Bearer access token (never the refresh cookie).
 * Returns 401 on missing/expired/invalid tokens so the frontend Axios interceptor can auto-refresh.
 * Attaches `req.userId` for downstream controllers.
 */
import { env } from "../config/env.js"
import jwt from "jsonwebtoken";

export const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized. Access token missing.",
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, env.jwtAccessKey, {
            algorithms: ["HS256"],
        });

        if (decoded.type !== "access" || !decoded.userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized. Invalid access token.",
            });
        }

        req.userId = decoded.userId;
        next();
    } catch (error) {
        const message =
            error.name === "TokenExpiredError"
                ? "Access token expired."
                : "Unauthorized. Invalid token.";

        return res.status(401).json({
            success: false,
            message,
        });
    }
};