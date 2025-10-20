import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Role } from "@prisma/client";
import { generateInvitationEmailTemplate } from "@/lib/email-templates/invitation-template";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Get the current user session
    const session = await getServerSession(authOptions);
    
    // Check if the user is authenticated and is a super admin
    if (!session?.user || session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    // Get query parameters for preview
    const searchParams = request.nextUrl.searchParams;
    const email = searchParams.get("email") || "example@email.com";
    const role = (searchParams.get("role") as "SUPER_ADMIN" | "EXAMINER") || "EXAMINER";
    
    // Generate preview email
    const sampleInvitationLink = `${process.env.NEXT_PUBLIC_APP_URL}/auth/admin-register?token=sample-token-123`;
    
    const emailHtml = generateInvitationEmailTemplate({
      recipientName: email.split('@')[0],
      role,
      invitationLink: sampleInvitationLink,
      expiryHours: 24
    });
    
    // Return HTML for preview
    return new NextResponse(emailHtml, {
      headers: {
        'Content-Type': 'text/html',
      },
    });
    
  } catch (error) {
    console.error("Error generating email preview:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}