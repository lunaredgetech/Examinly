import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export async function sendEmail(to: string, subject: string, html: string) {
  try {
    const info = await transporter.sendMail({
      from: `"Excellenta" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    })

    console.log('Email sent successfully:', info.messageId)
    return { success: true, messageId: info.messageId }
  } catch (error) {
    console.error('Failed to send email:', error)
    throw new Error('Failed to send email')
  }
}

export async function sendPasswordResetEmail(email: string, resetLink: string, userName?: string, studentName?: string) {
  const name = userName || 'User'
  const isStudentReset = !!studentName
  const subject = isStudentReset ? `Reset Password for ${studentName}` : 'Reset Your Excellenta Password'
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Your Password</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
        .warning { background: #fef3c7; border: 1px solid #f59e0b; color: #92400e; padding: 15px; border-radius: 5px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🔐 Password Reset</h1>
        <p>Excellenta Examination Platform</p>
      </div>

      <div class="content">
        <h2>Hello ${name},</h2>

        ${isStudentReset ? `<p>We received a request to reset the password for your student <strong>${studentName}</strong>. If you authorized this request, click the button below to set a new password for their account:</p>` : '<p>We received a request to reset your password for your Excellenta account. If you made this request, click the button below to set a new password:</p>'}

        <div style="text-align: center;">
          <a href="${resetLink}" class="button">Reset ${isStudentReset ? 'Student ' : ''}Password</a>
        </div>

        <div class="warning">
          <strong>Important:</strong> This link will expire in 24 hours for security reasons. If you didn't request a password reset, please ignore this email.
        </div>

        <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
        <p style="word-break: break-all; background: #e5e7eb; padding: 10px; border-radius: 5px;">${resetLink}</p>

        <p>For security reasons, this link can only be used once. If you need to reset ${isStudentReset ? 'your student\'s ' : 'your '}password again, please request a new reset link.</p>

        <p>If you have any questions or need assistance, please contact our support team at <a href="mailto:support@excellenta.co.ke">support@excellenta.co.ke</a>.</p>

        <p>Best regards,<br>The Excellenta Team</p>
      </div>

      <div class="footer">
        <p>This is an automated message from Excellenta. Please do not reply to this email.</p>
        <p>&copy; 2025 Excellenta. All rights reserved.</p>
      </div>
    </body>
    </html>
  `

  return sendEmail(email, subject, html)
}