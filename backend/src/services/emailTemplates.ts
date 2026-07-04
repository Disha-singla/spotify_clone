function layout(title: string, bodyHtml: string): string {
  return `
  <div style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #121212; color: #f5f5f5; border-radius: 12px;">
    <h1 style="font-size: 20px; color: #1DB954; margin: 0 0 16px;">${title}</h1>
    ${bodyHtml}
    <p style="margin-top: 32px; font-size: 12px; color: #888;">If you didn't request this, you can safely ignore this email.</p>
  </div>`;
}

export function verificationEmail(verifyUrl: string): { subject: string; html: string } {
  return {
    subject: "Verify your email",
    html: layout(
      "Confirm your email address",
      `<p style="font-size:14px;line-height:1.5;">Click the button below to verify your account. This link expires in 24 hours.</p>
       <a href="${verifyUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#1DB954;color:#000;text-decoration:none;border-radius:24px;font-weight:600;">Verify Email</a>
       <p style="font-size:12px;color:#aaa;margin-top:16px;word-break:break-all;">${verifyUrl}</p>`
    ),
  };
}

export function passwordResetEmail(resetUrl: string): { subject: string; html: string } {
  return {
    subject: "Reset your password",
    html: layout(
      "Reset your password",
      `<p style="font-size:14px;line-height:1.5;">We received a request to reset your password. This link expires in 1 hour.</p>
       <a href="${resetUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#1DB954;color:#000;text-decoration:none;border-radius:24px;font-weight:600;">Reset Password</a>
       <p style="font-size:12px;color:#aaa;margin-top:16px;word-break:break-all;">${resetUrl}</p>`
    ),
  };
}

export function passwordChangedEmail(): { subject: string; html: string } {
  return {
    subject: "Your password was changed",
    html: layout(
      "Password changed",
      `<p style="font-size:14px;line-height:1.5;">Your password was just changed. All other sessions have been signed out. If this wasn't you, reset your password immediately.</p>`
    ),
  };
}
