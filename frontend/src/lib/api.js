import axios from "axios";

// Stored in JS memory (never localStorage) to protect against XSS; restored on reload via /api/auth/refresh
let accessToken = null;
let refreshPromise = null;
let onAuthFailure = null;

export const setAccessToken = (token) => {
    accessToken = token || null;
};

export const getAccessToken = () => accessToken;

export const registerAuthFailureHandler = (handler) => {
    onAuthFailure = handler;
};

const api = axios.create({
    baseURL: (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, ""),
    withCredentials: true,
    headers: {
        "X-Requested-With": "XMLHttpRequest",
    },
});

api.interceptors.request.use((config) => {
    if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
});

// Public auth endpoints that may return 401 intentionally (e.g., bad password) without triggering token refresh
const SKIP_REFRESH_PATHS = [
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/refresh",
    "/api/auth/send-reset-otp",
    "/api/auth/verify-reset-otp",
    "/api/auth/forgot-password",
];

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;
        const url = originalRequest?.url || "";

        const path = url.split("?")[0];

        const shouldRefresh =
            status === 401 &&
            originalRequest &&
            !originalRequest._retry &&
            !SKIP_REFRESH_PATHS.includes(path);

        if (!shouldRefresh) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        // Deduplicate concurrent 401s so simultaneous failed requests share a single /refresh call.
        // Retry runs outside the refresh catch block so downstream 4xx/5xx errors don't force a logout.
        if (!refreshPromise) {
            refreshPromise = api
                .post("/api/auth/refresh")
                .then((res) => {
                    const newToken = res.data?.accessToken;
                    if (!newToken) {
                        throw new Error("Access token missing from refresh response.");
                    }
                    setAccessToken(newToken);
                    return newToken;
                })
                .catch((refreshError) => {
                    setAccessToken(null);
                    if (onAuthFailure) onAuthFailure();
                    throw refreshError;
                })
                .finally(() => {
                    refreshPromise = null;
                });
        }

        const newToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
    }
);

export default api;