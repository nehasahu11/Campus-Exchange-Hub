const nodemailer = require('nodemailer');
require('dotenv').config();

// Single shared transporter instance used for all outgoing emails
const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST,
  port:   parseInt(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Send an email
 * @param {Object} options
 * @param {string} options.to      - Recipient email address
 * @param {string} options.subject - Email subject line
 * @param {string} options.html    - HTML email body (from emailTemplates.js)
 * @returns {Promise<Object>} Nodemailer send result
 */
const sendEmail = async ({ to, subject, html }) => {
  const mailOptions = {
    from:    `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
    to,
    subject,
    html,
  };
  return await transporter.sendMail(mailOptions);
};

module.exports = { transporter, sendEmail };