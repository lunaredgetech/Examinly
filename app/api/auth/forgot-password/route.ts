import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendPasswordResetEmail } from '@/lib/email'
import { randomBytes } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const { email, username } = await request.json()

    if (!email && !username) {
      return NextResponse.json(
        { error: 'Email or username is required' },
        { status: 400 }
      )
    }

    let user = null
    let isStudentReset = false
    let parentInfo = null

    if (email) {
      // Find user by email (for regular users)
      user = await prisma.user.findUnique({
        where: { email }
      })
    } else if (username) {
      // Find student by username and get their parent
      const student = await prisma.user.findUnique({
        where: { username },
        include: {
          parent: true
        }
      })

      if (student && student.role === 'STUDENT' && student.parent) {
        // This is a student reset - we'll send email to parent but reset student's password
        user = student
        parentInfo = student.parent
        isStudentReset = true
      } else if (student && student.role !== 'STUDENT') {
        // Username belongs to a non-student user - treat as regular reset
        user = student
      } else {
        // Student not found or no parent
        user = null
      }
    }

    // Don't reveal if user exists or not for security (for email mode)
    // But for username mode, we can be more specific since it's for students
    if (!user) {
      if (username) {
        return NextResponse.json(
          { error: 'No student account found with this username' },
          { status: 404 }
        )
      } else {
        return NextResponse.json(
          { message: 'If an account with this email exists, a password reset link has been sent.' },
          { status: 200 }
        )
      }
    }

    // Generate reset token
    const resetToken = randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    // Save token to database
    await prisma.verificationToken.create({
      data: {
        identifier: `password-reset-${user.id}`,
        token: resetToken,
        expires
      }
    })

    // Generate reset link
    const resetLink = `${process.env.NEXTAUTH_URL}/auth/reset-password?token=${resetToken}&userId=${user.id}`

    // Determine who to send the email to
    let emailRecipient = user.email
    let emailUserName = user.name

    if (isStudentReset && parentInfo?.email) {
      // Send to parent's email for student resets
      emailRecipient = parentInfo.email
      emailUserName = parentInfo.name
    }

    if (!emailRecipient) {
      // No email available to send to
      if (username) {
        return NextResponse.json(
          { error: 'Unable to send reset email - no email address associated with this account' },
          { status: 400 }
        )
      } else {
        return NextResponse.json(
          { message: 'If an account with this email exists, a password reset link has been sent.' },
          { status: 200 }
        )
      }
    }

    // Send email
    try {
      await sendPasswordResetEmail(emailRecipient, resetLink, emailUserName || undefined, isStudentReset ? user.name || undefined : undefined)
    } catch (emailError) {
      console.error('Failed to send password reset email:', emailError)
      // Don't fail the request if email fails, but log it
    }

    return NextResponse.json(
      { message: username ? 'Password reset link sent to your parent\'s email address' : 'If an account with this email exists, a password reset link has been sent.' },
      { status: 200 }
    )

  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}