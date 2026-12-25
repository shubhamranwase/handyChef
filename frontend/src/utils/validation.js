// Keep PASSWORD_REGEX synced with backend/utils/authHelpers.js (72-char cap matches bcryptjs limit)
export const PASSWORD_REGEX =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,72}$/;

export const PASSWORD_RULE_MESSAGE =
    "Password must be 8-72 characters (no spaces) and include uppercase, lowercase, a number, and a special character.";

export const isStrongPassword = (password) =>
    typeof password === "string" && PASSWORD_REGEX.test(password);

export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
    error?.response?.data?.message || error?.message || fallback;