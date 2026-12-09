import nodemailer from 'nodemailer';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

/**
 * Sends a verification email using SMTP env vars if configured,
 * or falls back to logging the verification link in local development.
 */
export async function sendVerificationEmail(
  toEmail: string,
  userName: string,
  token: string
): Promise<void> {
  const verifyUrl = `${FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`;

  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpHost && smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Al-Mu'allim Academy" <${smtpUser}>`,
      to: toEmail,
      subject: "Verify your Al-Mu'allim account",
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #092B2B;">Assalamu Alaikum, ${userName}</h2>
          <p>Thank you for registering with <strong>Al-Mu'allim</strong>. Please click the button below to verify your email address:</p>
          <p style="margin: 24px 0;">
            <a href="${verifyUrl}" style="background: #0a6c4c; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              Verify Email Address
            </a>
          </p>
          <p style="font-size: 12px; color: #666;">Or copy this link: ${verifyUrl}</p>
        </div>
      `,
    });
    return;
  }

  // Local dev fallback when SMTP credentials are not configured
  console.log('\n======================================================');
  console.log(`📧 [DEV EMAIL VERIFICATION] To: ${toEmail}`);
  console.log(`🔗 Click to verify: ${verifyUrl}`);
  console.log('======================================================\n');
}

/**
 * Sends a password reset email using SMTP env vars if configured,
 * or falls back to logging the reset link in local development.
 */
export async function sendPasswordResetEmail(
  toEmail: string,
  userName: string,
  token: string
): Promise<void> {
  const resetUrl = `${FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;

  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpHost && smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Al-Mu'allim Academy" <${smtpUser}>`,
      to: toEmail,
      subject: "Reset your Al-Mu'allim password",
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #092B2B;">Assalamu Alaikum, ${userName}</h2>
          <p>We received a request to reset your <strong>Al-Mu'allim</strong> password. Click below to choose a new password (valid for 1 hour):</p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}" style="background: #0a6c4c; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              Reset Password
            </a>
          </p>
          <p style="font-size: 12px; color: #666;">Or copy this link: ${resetUrl}</p>
        </div>
      `,
    });
    return;
  }

  // Local dev fallback when SMTP credentials are not configured
  console.log('\n======================================================');
  console.log(`🔑 [DEV PASSWORD RESET] To: ${toEmail}`);
  console.log(`🔗 Click to reset password: ${resetUrl}`);
  console.log('======================================================\n');
}
