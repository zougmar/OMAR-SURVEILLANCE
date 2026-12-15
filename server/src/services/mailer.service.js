import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export async function sendPasswordResetEmail({ to, resetUrl }) {
  if (!env.smtp.host || !env.smtp.from) {
    logger.warn('SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM to deliver password reset email.');
    if (!env.isProduction) {
      logger.info(`Development password reset link for ${to}: ${resetUrl}`);
    }
    return { delivered: false, reason: 'smtp_not_configured' };
  }

  const nodemailer = await import('nodemailer');
  const transport = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
  await transport.sendMail({
    from: env.smtp.from,
    to,
    subject: 'OMAR SURVEILLANCE — password reset',
    text: `Reset your password using this link (valid for 30 minutes):\n${resetUrl}\n\nIf you did not request this, you can ignore the message.`,
  });
  return { delivered: true };
}
