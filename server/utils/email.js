const nodemailer = require('nodemailer');
const config = require('../config/config');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.mail.host,
      port: config.mail.port,
      auth: config.mail.user && config.mail.pass ? { user: config.mail.user, pass: config.mail.pass } : undefined,
      tls: { rejectUnauthorized: false }
    });
  }
  return transporter;
}

async function sendEmail({ to, subject, text, html }) {
  try {
    const transport = getTransporter();
    if (transport.transporter) {
      await transport.sendMail({
        from: `${config.mail.fromName} <${config.mail.from}>`,
        to,
        subject,
        text,
        html
      });
    } else {
      // Dev fallback: log to console if no SMTP credentials
      console.log('[EMAIL] To:', to, '| Subject:', subject);
      console.log('[EMAIL] Body:', text);
    }
    return { success: true };
  } catch (err) {
    console.error('[EMAIL ERROR]', err.message);
    // Don't throw - email failures shouldn't break registration/login flows
    return { success: false, error: err.message };
  }
}

module.exports = { sendEmail };
