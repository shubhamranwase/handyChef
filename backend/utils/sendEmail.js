/**
 * Sends transactional emails via Nodemailer.
 * In development, missing SMTP vars log the email/OTP to stdout so buyers can test without setup.
 * In production (NODE_ENV=production), missing SMTP credentials intentionally throw an error.
 */

import { transporter } from "../config/nodemailer.js";

const isSmtpConfigured = () =>
    Boolean(
        (process.env.SMTP_USER || process.env.GMAIL_USER) &&
        (process.env.SMTP_PASS || process.env.GMAIL_APP_PASS) &&
        process.env.SENDER_EMAIL
    );

export const sendEmail = async ({ to, subject, html, devNote }) => {
    if (!isSmtpConfigured()) {
        if (process.env.NODE_ENV !== "production") {
            console.log(
                `[DEV EMAIL FALLBACK] To: ${to} | Subject: ${subject}${devNote ? ` | ${devNote}` : ""}`
            );
            return;
        }
        throw new Error("SMTP credentials are not configured in production.");
    }

    await transporter.sendMail({
        from: process.env.SENDER_EMAIL,
        to,
        subject,
        html,
    });
};