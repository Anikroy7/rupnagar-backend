const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: "anikkumerroy7@gmail.com",
    pass: "rtpz fgid laup splc",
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
    from: "anikkumerroy7@gmail.com",
    to,
    subject,
    text,
    html,
  });
};
