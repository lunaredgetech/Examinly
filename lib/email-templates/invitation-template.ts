/**
 * Professional Email Template for Excellenta
 * Includes responsive design and brand consistency
 */

interface EmailTemplateOptions {
  recipientName?: string;
  role: string;
  invitationLink: string;
  expiryHours?: number;
}

export function generateInvitationEmailTemplate({
  recipientName = "there",
  role,
  invitationLink,
  expiryHours = 24
}: EmailTemplateOptions): string {
  const roleDisplayName = role === "SUPER_ADMIN" ? "Super Administrator" : "Examiner";
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to Excellenta</title>
    <style>
        /* Reset and base styles */
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            line-height: 1.6;
            color: #374151;
            background-color: #f9fafb;
        }
        
        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        
        /* Header with emerald gradient */
        .header {
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            padding: 40px 30px;
            text-align: center;
            color: white;
        }
        
        .logo-section {
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 20px;
        }
        
        .logo-icon {
            width: 32px;
            height: 32px;
            margin-right: 12px;
            filter: brightness(0) invert(1);
        }
        
        .logo-text {
            font-size: 28px;
            font-weight: 700;
            letter-spacing: -0.02em;
        }
        
        .header-subtitle {
            font-size: 18px;
            opacity: 0.95;
            font-weight: 500;
        }
        
        /* Main content */
        .content {
            padding: 40px 30px;
        }
        
        .greeting {
            font-size: 20px;
            font-weight: 600;
            color: #111827;
            margin-bottom: 24px;
        }
        
        .message {
            font-size: 16px;
            line-height: 1.7;
            color: #4b5563;
            margin-bottom: 32px;
        }
        
        .role-badge {
            display: inline-block;
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            color: white;
            padding: 6px 16px;
            border-radius: 20px;
            font-weight: 600;
            font-size: 14px;
            margin: 0 4px;
        }
        
        /* Call to action button */
        .cta-section {
            text-align: center;
            margin: 40px 0;
        }
        
        .cta-button {
            display: inline-block;
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            color: white;
            text-decoration: none;
            padding: 16px 32px;
            border-radius: 8px;
            font-weight: 600;
            font-size: 16px;
            transition: all 0.3s ease;
            box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
        }
        
        .cta-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(16, 185, 129, 0.4);
        }
        
        /* Info sections */
        .info-box {
            background: #f3f4f6;
            border-left: 4px solid #10b981;
            padding: 20px;
            margin: 24px 0;
            border-radius: 0 8px 8px 0;
        }
        
        .info-title {
            font-weight: 600;
            color: #111827;
            margin-bottom: 8px;
        }
        
        .info-text {
            color: #6b7280;
            font-size: 14px;
        }
        
        /* Features list */
        .features {
            margin: 32px 0;
        }
        
        .features-title {
            font-size: 18px;
            font-weight: 600;
            color: #111827;
            margin-bottom: 16px;
        }
        
        .feature-item {
            display: flex;
            align-items: center;
            margin-bottom: 12px;
            padding: 8px 0;
        }
        
        .feature-icon {
            width: 20px;
            height: 20px;
            background: #10b981;
            border-radius: 50%;
            margin-right: 12px;
            flex-shrink: 0;
        }
        
        .feature-text {
            color: #4b5563;
            font-size: 15px;
        }
        
        /* Footer */
        .footer {
            background: #f9fafb;
            padding: 30px;
            text-align: center;
            border-top: 1px solid #e5e7eb;
        }
        
        .footer-text {
            color: #6b7280;
            font-size: 14px;
            margin-bottom: 16px;
        }
        
        .footer-links {
            margin-bottom: 20px;
        }
        
        .footer-link {
            color: #10b981;
            text-decoration: none;
            margin: 0 12px;
            font-weight: 500;
        }
        
        .footer-link:hover {
            text-decoration: underline;
        }
        
        .company-info {
            color: #9ca3af;
            font-size: 12px;
            line-height: 1.5;
        }
        
        /* Responsive design */
        @media (max-width: 600px) {
            .email-container {
                margin: 10px;
                border-radius: 8px;
            }
            
            .header, .content, .footer {
                padding: 24px 20px;
            }
            
            .logo-text {
                font-size: 24px;
            }
            
            .header-subtitle {
                font-size: 16px;
            }
            
            .greeting {
                font-size: 18px;
            }
            
            .cta-button {
                padding: 14px 28px;
                font-size: 15px;
            }
        }
    </style>
</head>
<body>
    <div style="padding: 20px 0; background-color: #f9fafb;">
        <div class="email-container">
            <!-- Header -->
            <div class="header">
                <div class="logo-section">
                    <!-- Book icon SVG -->
                    <svg class="logo-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/>
                        <path d="M6.5 2H20v13H6.5a1 1 0 0 0 0 2H20v2H6.5A2.5 2.5 0 0 1 4 16.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                    </svg>
                    <div class="logo-text">Excellenta</div>
                </div>
                <div class="header-subtitle">Excellence in Education Technology</div>
            </div>
            
            <!-- Main Content -->
            <div class="content">
                <div class="greeting">Hello ${recipientName}! 👋</div>
                
                <div class="message">
                    We're excited to invite you to join the <strong>Excellenta</strong> platform as a 
                    <span class="role-badge">${roleDisplayName}</span>
                </div>
                
                <div class="message">
                    Excellenta is a cutting-edge examination management system designed to streamline 
                    the entire assessment process. As a ${roleDisplayName}, you'll have access to 
                    powerful tools to create, manage, and analyze examinations with ease.
                </div>
                
                <div class="features">
                    <div class="features-title">What you can do with Excellenta:</div>
                    ${role === "SUPER_ADMIN" ? `
                    <div class="feature-item">
                        <div class="feature-icon"></div>
                        <div class="feature-text">Full system administration and user management</div>
                    </div>
                    <div class="feature-item">
                        <div class="feature-icon"></div>
                        <div class="feature-text">Advanced analytics and reporting capabilities</div>
                    </div>
                    <div class="feature-item">
                        <div class="feature-icon"></div>
                        <div class="feature-text">Billing and subscription management</div>
                    </div>
                    ` : `
                    <div class="feature-item">
                        <div class="feature-icon"></div>
                        <div class="feature-text">Create and customize comprehensive examinations</div>
                    </div>
                    <div class="feature-item">
                        <div class="feature-icon"></div>
                        <div class="feature-text">Monitor exam progress and student performance</div>
                    </div>
                    `}
                    <div class="feature-item">
                        <div class="feature-icon"></div>
                        <div class="feature-text">Secure and reliable examination environment</div>
                    </div>
                    <div class="feature-item">
                        <div class="feature-icon"></div>
                        <div class="feature-text">Real-time collaboration with educational institutions</div>
                    </div>
                </div>
                
                <div class="cta-section">
                    <a href="${invitationLink}" class="cta-button">Complete Registration →</a>
                </div>
                
                <div class="info-box">
                    <div class="info-title">⏰ Important Security Notice</div>
                    <div class="info-text">
                        This invitation link is valid for <strong>${expiryHours} hours</strong> from the time it was sent. 
                        For security reasons, please complete your registration promptly.
                    </div>
                </div>
                
                <div class="message" style="margin-top: 32px; font-size: 15px;">
                    If you have any questions or need assistance, our support team is here to help. 
                    Simply reply to this email or contact us directly.
                </div>
                
                <div class="message" style="font-size: 15px; color: #6b7280;">
                    Welcome to the future of educational assessment!<br>
                    <strong>The Excellenta Team</strong>
                </div>
            </div>
            
            <!-- Footer -->
            <div class="footer">
                <div class="footer-text">
                    This email was sent because you were invited to join Excellenta.
                </div>
                
                <div class="footer-links">
                    <a href="#" class="footer-link">Help Center</a>
                    <a href="#" class="footer-link">Privacy Policy</a>
                    <a href="#" class="footer-link">Terms of Service</a>
                </div>
                
                <div class="company-info">
                    © 2024 Excellenta. All rights reserved.<br>
                    Excellence in Education Technology
                </div>
            </div>
        </div>
        
        <!-- Fallback for email clients that don't support the button -->
        <div style="text-align: center; margin: 20px 0; display: none;">
            <p style="color: #6b7280; font-size: 14px;">
                If the button above doesn't work, copy and paste this link into your browser:<br>
                <a href="${invitationLink}" style="color: #10b981; word-break: break-all;">${invitationLink}</a>
            </p>
        </div>
    </div>
</body>
</html>
`;
}

// Export additional template functions for other email types
export function generateWelcomeEmailTemplate(name: string, role: string): string {
  // Implementation for welcome email after successful registration
  return `<!-- Welcome email template would go here -->`;
}

export function generatePasswordResetEmailTemplate(name: string, resetLink: string): string {
  return `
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

        <p>We received a request to reset your password for your Excellenta account. If you made this request, click the button below to set a new password:</p>

        <div style="text-align: center;">
          <a href="${resetLink}" class="button">Reset My Password</a>
        </div>

        <div class="warning">
          <strong>Important:</strong> This link will expire in 24 hours for security reasons. If you didn't request a password reset, please ignore this email.
        </div>

        <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
        <p style="word-break: break-all; background: #e5e7eb; padding: 10px; border-radius: 5px;">${resetLink}</p>

        <p>For security reasons, this link can only be used once. If you need to reset your password again, please request a new reset link.</p>

        <p>If you have any questions or need assistance, please contact our support team at <a href="mailto:support@excellenta.co.ke">support@excellenta.co.ke</a>.</p>

        <p>Best regards,<br>The Excellenta Team</p>
      </div>

      <div class="footer">
        <p>This is an automated message from Excellenta. Please do not reply to this email.</p>
        <p>&copy; 2025 Excellenta. All rights reserved.</p>
      </div>
    </body>
    </html>
  `;
}