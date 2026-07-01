/**
 * Simulated email notification service
 * In a real-world scenario, this module would configure nodemailer
 * using SMTP, SendGrid, Amazon SES, or Mailgun.
 */

const sendEmail = async ({ to, subject, html, text }) => {
  try {
    console.log(`[EMAIL DISPATCH] -----------------------------------------`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Message Preview:`);
    console.log(text || html.replace(/<[^>]*>/g, ' ').substring(0, 150) + '...');
    console.log(`--------------------------------------------------------`);
    
    // In production:
    // const transporter = nodemailer.createTransport({ host, port, auth });
    // await transporter.sendMail({ from, to, subject, text, html });
    
    return { success: true, messageId: 'simulated-id-' + Math.random().toString(36).substr(2, 9) };
  } catch (error) {
    console.error('Failed to dispatch email: ', error);
    throw new Error('Email dispatch failed.');
  }
};

/**
 * Dispatch verification email
 */
const sendVerificationEmail = async (email, token) => {
  const verifyLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify-email?token=${token}`;
  return sendEmail({
    to: email,
    subject: 'Verify Your Social Media Dashboard Account',
    html: `
      <h2>Welcome to Social Media Analytics Dashboard</h2>
      <p>Thank you for signing up! Please verify your email address by clicking the link below:</p>
      <p><a href="${verifyLink}" style="padding: 10px 20px; background-color: #6366f1; color: white; text-decoration: none; border-radius: 5px; display: inline-block;">Verify Email</a></p>
      <p>Or copy and paste this link into your browser: <br/> ${verifyLink}</p>
    `,
    text: `Verify your email by opening this link: ${verifyLink}`
  });
};

/**
 * Dispatch password reset email
 */
const sendPasswordResetEmail = async (email, token) => {
  const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
  return sendEmail({
    to: email,
    subject: 'Reset Your Dashboard Password',
    html: `
      <h2>Password Reset Request</h2>
      <p>You requested a password reset. Please click the link below to set a new password. This link is valid for 1 hour.</p>
      <p><a href="${resetLink}" style="padding: 10px 20px; background-color: #ef4444; color: white; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a></p>
      <p>If you did not request this, you can safely ignore this email.</p>
    `,
    text: `Reset your password by opening this link: ${resetLink}`
  });
};

/**
 * Dispatch post published notification
 */
const sendPostAlert = async (email, postContent, status, errorMsg = '') => {
  const isSuccess = status === 'SUCCESS';
  const statusLabel = isSuccess ? 'Successfully Published' : 'Publishing Failed';
  const color = isSuccess ? '#10b981' : '#ef4444';

  return sendEmail({
    to: email,
    subject: `[Publish Alert] Social Post ${status}`,
    html: `
      <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: ${color};">${statusLabel}</h2>
        <p>Your scheduled post status updated:</p>
        <blockquote style="background-color: #f3f4f6; padding: 15px; border-left: 4px solid ${color}; italic;">
          "${postContent}"
        </blockquote>
        ${!isSuccess ? `<p style="color: #ef4444;"><strong>Error Detail:</strong> ${errorMsg}</p>` : ''}
        <p>Go to your <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard">Dashboard</a> to review details.</p>
      </div>
    `,
    text: `Your scheduled post publishing update: ${statusLabel}. Post content: "${postContent}"`
  });
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendPostAlert
};
