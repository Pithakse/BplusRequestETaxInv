/**
 * Simple SMTP mail sender for daily summary emails.
 * Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM in .env to enable.
 */

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  try {
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport({
      host,
      port: Number(port),
      secure: port === '465',
      auth: { user, pass }
    });
    return transporter;
  } catch (e) {
    console.error('Mail transporter init failed:', e.message);
    return null;
  }
}

const MAIL_FROM = process.env.MAIL_FROM || process.env.SMTP_USER || 'noreply@localhost';

/**
 * Send email. Options: { to, subject, text, html? }
 * Returns promise that resolves when sent, or rejects on error.
 */
async function sendEmail(options) {
  const trans = getTransporter();
  if (!trans) {
    console.warn('Email not configured: set SMTP_HOST, SMTP_USER, SMTP_PASS in .env');
    return;
  }
  await trans.sendMail({
    from: MAIL_FROM,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html || undefined
  });
}

module.exports = { sendEmail, getTransporter };
