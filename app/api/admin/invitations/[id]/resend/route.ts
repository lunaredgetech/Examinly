import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { randomUUID } from "crypto"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import { authOptions } from "@/lib/auth"

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id
    
    // Get the current user session
    const session = await getServerSession(authOptions)
    
    // Check if the user is authenticated and is a super admin
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    
    if (session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }
    
    // Find the invitation
    const invitation = await prisma.invitation.findUnique({
      where: { id },
    })
    
    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 })
    }
    
    // Check if the invitation belongs to the current user
    if (invitation.createdById !== session.user.id) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }
    
    // Check if the invitation has been used
    if (invitation.used) {
      return NextResponse.json({ error: "This invitation has already been used" }, { status: 400 })
    }
    
    // Generate a new token and expiration date (24 hours from now)
    const token = randomUUID()
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000)
    
    // Update the invitation
    const updatedInvitation = await prisma.invitation.update({
      where: { id },
      data: {
        token,
        expires,
      },
    })
    
    // Send the resend invitation email with professional template
    const invitationLink = `${process.env.NEXT_PUBLIC_APP_URL}/auth/admin-register?token=${token}`;

    // Import the professional email template
    const { generateInvitationEmailTemplate } = await import("@/lib/email-templates/invitation-template");

    // Setup Nodemailer transporter
    const nodemailer = require("nodemailer");
    const transporter = nodemailer.createTransporter({
      service: "gmail",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Generate professional HTML email
    const emailHtml = generateInvitationEmailTemplate({
      recipientName: invitation.email.split('@')[0],
      role: invitation.role,
      invitationLink,
      expiryHours: 24
    });

    // Generate plain text version
    const { generatePlainTextInvitationEmail } = await import("@/lib/email-templates/plain-text-templates");
    const emailText = generatePlainTextInvitationEmail({
      recipientName: invitation.email.split('@')[0],
      role: invitation.role,
      invitationLink,
      expiryHours: 24
    });

    const mailOptions = {
      from: `"Excellenta Team" <${process.env.SMTP_USER}>`,
      to: invitation.email,
      subject: `Resent: Welcome to Excellenta - ${invitation.role === 'SUPER_ADMIN' ? 'Super Administrator' : 'Examiner'} Invitation`,
      html: emailHtml,
      text: emailText,
    };

    try {
      await transporter.sendMail(mailOptions);
    } catch (mailError) {
      console.error("Error sending resend invitation email:", mailError);
      // Don't fail the API call if email sending fails, just log the error
    }
    
    return NextResponse.json({
      success: true,
      message: "Invitation resent successfully",
      data: {
        invitation: {
          id: updatedInvitation.id,
          email: updatedInvitation.email,
          role: updatedInvitation.role,
          expires: updatedInvitation.expires,
        },
        invitationLink,
      },
    })
  } catch (error) {
    console.error("Error resending invitation:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
