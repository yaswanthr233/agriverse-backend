import { env } from '../config/env';

export async function sendOtpEmail(to: string, otp: string, fullName: string): Promise<void> {
  if (env.EMAIL_ENABLED && env.SMTP_HOST) {
    // In production with configured SMTP, nodemailer or similar can be plugged in
    console.log(`[email] Dispatching OTP ${otp} to ${to}`);
  } else {
    console.log(`[email:dev] Simulated OTP for ${fullName} <${to}>: ${otp}`);
  }
}

export async function sendPasswordResetSuccessEmail(to: string, fullName: string): Promise<void> {
  console.log(`[email:dev] Password reset successfully for ${fullName} <${to}>`);
}
