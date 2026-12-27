import nodemailer from "nodemailer";
/**
 * Provider-agnostic mail sender. In development, emails are logged instead
 * of sent. Wire a real provider (Resend, SES, Postmark...) by reading its
 * API key from an env var here — never hardcode credentials.
 */
interface MailPayload {
  to: string;
  subject: string;
  text: string;
}

export async function sendMail({ to, subject, text }: MailPayload, secret = false): Promise<boolean> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (user && pass) {
    try {
      await nodemailer.createTransport({ service: "gmail", auth: { user, pass } })
        .sendMail({ from: `AEGIS 4D SOC <${user}>`, to, subject, text });
      return true;
    } catch (err) {
      console.error("Gmail send failed:", err);
    }
  }
  // No Gmail configured (or sending failed): the link goes to sentinel.log
  if (!secret) console.log(`[mail] To: ${to} | ${subject}\n${text}`);
  return false;
}

export function buildVerificationEmail(email: string, token: string) {
  const url = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/verify-email?token=${token}`;
  return {
    to: email,
    subject: "Verify your AEGIS 4D SOC account",
    text: `Confirm your account by visiting: ${url}\nThis link expires in 24 hours.`,
  };
}

export function buildPasswordResetEmail(email: string, token: string) {
  const url = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/reset-password?token=${token}`;
  return {
    to: email,
    subject: "Reset your AEGIS 4D SOC password",
    text: `Reset your password here: ${url}\nThis link expires in 1 hour. If you did not request this, ignore this email.`,
  };
}
