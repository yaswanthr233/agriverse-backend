"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendOtpEmail = sendOtpEmail;
exports.sendPasswordResetSuccessEmail = sendPasswordResetSuccessEmail;
const env_1 = require("../config/env");
async function sendOtpEmail(to, otp, fullName) {
    if (env_1.env.EMAIL_ENABLED && env_1.env.SMTP_HOST) {
        // In production with configured SMTP, nodemailer or similar can be plugged in
        console.log(`[email] Dispatching OTP ${otp} to ${to}`);
    }
    else {
        console.log(`[email:dev] Simulated OTP for ${fullName} <${to}>: ${otp}`);
    }
}
async function sendPasswordResetSuccessEmail(to, fullName) {
    console.log(`[email:dev] Password reset successfully for ${fullName} <${to}>`);
}
