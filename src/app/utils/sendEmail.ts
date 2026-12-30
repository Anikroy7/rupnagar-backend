const nodemailer = require("nodemailer");
import config from "../config";

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: config.smtp_user,
    pass: config.smtp_pass,
  },
});

export const sendEmail = async ({
  to,
  subject,
  html,
  text = "",
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}) => {
  await transporter.sendMail({
    from: config.smtp_user,
    to,
    subject,
    text,
    html,
  });
};
