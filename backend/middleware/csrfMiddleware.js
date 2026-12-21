/**
 * Lightweight CSRF guard for cookie-authenticated endpoints (/refresh, /logout).
 * Browsers block cross-site HTML forms from setting custom headers, and non-allowlisted
 * origins fail CORS preflight before reaching this middleware.
 * Note: Postman/mobile clients calling /refresh or /logout must include `X-Requested-With: XMLHttpRequest`.
 */

export const requireCustomHeader = (req, res, next) => {
    if (req.headers["x-requested-with"] !== "XMLHttpRequest") {
        return res.status(403).json({
            success: false,
            message: "Forbidden. Missing required request header.",
        });
    }
    next();
};