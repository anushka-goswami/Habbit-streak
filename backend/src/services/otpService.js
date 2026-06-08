import bcrypt from "bcryptjs";
import crypto from "crypto";
import nodemailer from "nodemailer";

export function createOtp() {
  return crypto.randomInt(100000, 999999).toString();
}

export async function hashOtp(otp) {
  return bcrypt.hash(otp, 10);
}

export async function verifyOtp(candidate, hash) {
  return bcrypt.compare(candidate, hash);
}

export async function sendOtpEmail(user, otp) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.log(`Development OTP for ${user.email}: ${otp}`);
    return { delivered: false, devOtp: otp };
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });

  await transporter.sendMail({
    from: SMTP_FROM || "Habit Streak Maker <no-reply@habitstreak.local>",
    to: user.email,
    subject: "Your Habit Streak Maker OTP",
    text: `Your verification OTP is ${otp}. It expires in 10 minutes.`
  });

  return { delivered: true };
}
