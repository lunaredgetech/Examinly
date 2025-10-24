import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { randomUUID } from "crypto"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import { authOptions } from "@/lib/auth"

// Define validation schema
const inviteUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  role: z.enum([Role.SUPER_ADMIN, Role.EXAMINER]),
})

export async function POST(request: NextRequest) {
  try {
    // Get the current user session
    const session = await getServerSession(authOptions)
    
    // Check if the user is authenticated and is an admin
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    
    // Only SUPER_ADMIN can invite others
    if (session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ error: "Permission denied. Only Super Admins can send invitations." }, { status: 403 })
    }
    
    // Parse and validate the request body
    const body = await request.json()
    const { email, role } = inviteUserSchema.parse(body)
    
    // Check if a user with this email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    })
    
    if (existingUser) {
      return NextResponse.json({ error: "A user with this email already exists" }, { status: 400 })
    }
    
    // Check if there's an active invitation for this email
    const existingInvitation = await prisma.invitation.findFirst({
      where: {
        email,
        expires: { gt: new Date() },
        used: false,
      },
    })
    
    if (existingInvitation) {
      return NextResponse.json({ error: "An active invitation already exists for this email" }, { status: 400 })
    }
    
    // Generate a token and expiration date (24 hours from now)
    const token = randomUUID()
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000)
    
    // Create the invitation
    const invitation = await prisma.invitation.create({
      data: {
        email,
        role,
        token,
        expires,
        createdById: session.user.id,
      },
    })
    
    // Send invitation email using Nodemailer
    const invitationLink = `${process.env.NEXT_PUBLIC_APP_URL}/auth/admin-register?token=${token}`;

    // Setup Nodemailer transporter (example uses Gmail, replace with your SMTP config)
    const nodemailer = require("nodemailer");
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const mailOptions = {
      from: `"Excellenta Team" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Welcome to Excellenta - ${role === 'SUPER_ADMIN' ? 'Super Administrator' : 'Examiner'} Invitation`,
      html: await (async () => {
        const { generateInvitationEmailTemplate } = await import("@/lib/email-templates/invitation-template");
        return generateInvitationEmailTemplate({
          recipientName: email.split('@')[0],
          role,
          invitationLink,
          expiryHours: 24
        });
      })(),
      text: await (async () => {
        const { generatePlainTextInvitationEmail } = await import("@/lib/email-templates/plain-text-templates");
        return generatePlainTextInvitationEmail({
          recipientName: email.split('@')[0],
          role,
          invitationLink,
          expiryHours: 24
        });
      })(),
    };

    try {
      await transporter.sendMail(mailOptions);
    } catch (mailError) {
      console.error("Error sending invitation email:", mailError);
      return NextResponse.json({ error: "Failed to send invitation email" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Invitation sent successfully",
      data: {
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expires: invitation.expires,
        },
        invitationLink,
      },
    });
  } catch (error) {
    console.error("Error sending invitation:", error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: error.errors,
        },
        { status: 400 },
      )
    }
    
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get the current user session
    const session = await getServerSession(authOptions)
    
    // Check if the user is authenticated and is a super admin
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    
    if (session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }
    
    // Fetch all invitations created by the current user
    const invitations = await prisma.invitation.findMany({
      where: {
        createdById: session.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
    })
    
    // Generate invitation links for active invitations
    const invitationsWithLinks = invitations.map(invitation => {
      const isActive = !invitation.used && invitation.expires > new Date()
      
      return {
        ...invitation,
        // Only include invitation link for active invitations
        invitationLink: isActive 
          ? `${process.env.NEXT_PUBLIC_APP_URL}/auth/admin-register?token=${invitation.token}`
          : undefined,
      }
    })
    
    return NextResponse.json({
      success: true,
      data: {
        invitations: invitationsWithLinks,
      },
    })
  } catch (error) {
    console.error("Error fetching invitations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
