const nodemailer = require('nodemailer');

const sendEmail = async ({ to, subject, text }) => {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } = process.env;
  if (!EMAIL_HOST || !EMAIL_PORT || !EMAIL_USER || !EMAIL_PASS || !EMAIL_FROM) {
    throw new Error('Email service is not configured on the server');
  }

  const port = Number(EMAIL_PORT);
  const transporter = nodemailer.createTransport({
    host: EMAIL_HOST,
    port,
    secure: port === 465,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });

  const info = await transporter.sendMail({
    from: EMAIL_FROM,
    to,
    subject,
    text,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);

  return { info, previewUrl };
};

module.exports = sendEmail;