export const renderVerifyEmailTemplate = (
  verifyURL: string,
  userName = "there",
) => {
  return `
    <div style="margin:0;padding:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fb;padding:32px 16px;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,0.08);">
              <tr>
                <td style="background:linear-gradient(135deg,#111827,#1f2937);padding:28px 32px;text-align:center;">
                  <div style="font-size:28px;font-weight:700;color:#ffffff;letter-spacing:0.5px;">Verify Your Email</div>
                </td>
              </tr>
              <tr>
                <td style="padding:34px 32px 24px;">
                  <div style="font-size:18px;font-weight:700;color:#111827;margin-bottom:12px;">Hi ${userName},</div>
                  <div style="font-size:15px;line-height:1.8;color:#475467;margin-bottom:24px;">
                    Thanks for joining us. To complete your registration and activate your account, please verify your email address by clicking the button below.
                  </div>
                  <div style="text-align:center;margin:28px 0;">
                    <a href="${verifyURL}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:999px;font-size:15px;font-weight:700;">
                      Verify Email
                    </a>
                  </div>
                  <div style="font-size:13px;line-height:1.8;color:#64748b;">
                    If the button does not work, copy and paste this link into your browser:<br />
                    <span style="word-break:break-all; color:#2563eb;">${verifyURL}</span>
                  </div>
                </td>
              </tr>
              <tr>
                <td style="padding:0 32px 32px;">
                  <div style="border-top:1px solid #e5e7eb;padding-top:18px;font-size:12px;color:#64748b;text-align:center;">
                    This verification link will expire in 10 minutes.
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>
  `;
};
