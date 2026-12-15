import axios from "axios";

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const sendPasswordResetEmail = async ({ email, username, resetToken }) => {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!resendKey) {
    throw new Error("RESEND_API_KEY is not configured");
  }

  const frontendUrl = (
    process.env.FRONTEND_URL || "https://fortuneae.com"
  ).replace(/\/+$/, "");
  const resetUrl = `${frontendUrl}/register/reset-password/${encodeURIComponent(resetToken)}`;
  const from = process.env.RESEND_FROM || "Fortune <onboarding@resend.dev>";

  await axios.post(
    "https://api.resend.com/emails",
    {
      from,
      to: [email],
      subject: "Reset your Fortune account password",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden">
          <div style="background:linear-gradient(135deg,#dce9ff,#e7e1ff);padding:32px;text-align:center">
            <div style="font-size:24px;font-weight:800;letter-spacing:2px;color:#171717">FORTUNE</div>
          </div>
          <div style="padding:32px;color:#334155">
            <h1 style="margin-top:0;color:#171717;font-size:24px">Reset your password</h1>
            <p>Hello ${escapeHtml(username || "there")},</p>
            <p>We received a request to reset your Fortune account password. Use the button below to choose a new password.</p>
            <p style="text-align:center;margin:32px 0">
              <a href="${resetUrl}" style="display:inline-block;background:#171717;color:#ffffff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:bold">Reset Password</a>
            </p>
            <p>This link expires in 15 minutes. If you did not request it, you can safely ignore this email.</p>
            <p style="font-size:13px;color:#64748b;word-break:break-all">If the button does not work, copy and paste this link:<br>${resetUrl}</p>
          </div>
        </div>
      `,
    },
    {
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
    },
  );
};

export default sendPasswordResetEmail;
