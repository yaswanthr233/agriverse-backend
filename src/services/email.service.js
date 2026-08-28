import { env } from '../config/env.js';

export async function sendOtpEmail(to, otp, fullName) {
  if (env.EMAIL_ENABLED && env.SMTP_HOST) {
    console.log(`[email] Dispatching OTP ${otp} to ${to}`);
  } else {
    console.log(`[email:dev] Simulated OTP for ${fullName} <${to}>: ${otp}`);
  }
}

export async function sendPasswordResetSuccessEmail(to, fullName) {
  console.log(`[email:dev] Password reset successfully for ${fullName} <${to}>`);
}
