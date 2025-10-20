/**
 * Plain text email templates for email clients that don't support HTML
 */

interface EmailTemplateOptions {
  recipientName?: string;
  role: string;
  invitationLink: string;
  expiryHours?: number;
}

export function generatePlainTextInvitationEmail({
  recipientName = "there",
  role,
  invitationLink,
  expiryHours = 24
}: EmailTemplateOptions): string {
  const roleDisplayName = role === "SUPER_ADMIN" ? "Super Administrator" : "Examiner";
  
  return `
EXCELLENTA - INVITATION TO JOIN

Hello ${recipientName}!

We're excited to invite you to join the Excellenta platform as a ${roleDisplayName}.

Excellenta is a cutting-edge examination management system designed to streamline 
the entire assessment process. As a ${roleDisplayName}, you'll have access to 
powerful tools to create, manage, and analyze examinations with ease.

COMPLETE YOUR REGISTRATION:
${invitationLink}

${role === "SUPER_ADMIN" ? 
`As a Super Administrator, you'll be able to:
• Full system administration and user management
• Advanced analytics and reporting capabilities  
• Billing and subscription management` :
`As an Examiner, you'll be able to:
• Create and customize comprehensive examinations
• Monitor exam progress and student performance`}

• Secure and reliable examination environment
• Real-time collaboration with educational institutions

IMPORTANT SECURITY NOTICE:
This invitation link is valid for ${expiryHours} hours from the time it was sent.
For security reasons, please complete your registration promptly.

If you have any questions or need assistance, our support team is here to help.
Simply reply to this email or contact us directly.

Welcome to the future of educational assessment!

The Excellenta Team
Excellence in Education Technology

---
© 2024 Excellenta. All rights reserved.

If the link above doesn't work, copy and paste it into your browser:
${invitationLink}
`.trim();
}

export function generatePlainTextWelcomeEmail(name: string, role: string): string {
  return `
EXCELLENTA - WELCOME TO THE PLATFORM

Hello ${name}!

Welcome to Excellenta! Your account has been successfully created.

You can now access your dashboard and start using all the features available
to you as a ${role === "SUPER_ADMIN" ? "Super Administrator" : "Examiner"}.

LOGIN: ${process.env.NEXT_PUBLIC_APP_URL}/auth/login

If you need any help getting started, please don't hesitate to reach out.

Best regards,
The Excellenta Team
`.trim();
}