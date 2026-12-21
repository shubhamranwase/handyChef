import nodemailer from "nodemailer";

// Defaults to Gmail STARTTLS (port 587). Set SMTP_SECURE=true only when using port 465 (SSL/TLS).

export const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    auth: {
        user: process.env.SMTP_USER || process.env.GMAIL_USER,
        pass: process.env.SMTP_PASS || process.env.GMAIL_APP_PASS,
    },
});