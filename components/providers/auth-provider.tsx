"use client"

import type React from "react"
import type { Session } from "next-auth"
import { SessionProvider } from "next-auth/react"

type Props = {
  children: React.ReactNode
  session?: Session | null
}

export function AuthProvider({ children, session }: Props) {
  return <SessionProvider session={session ?? undefined}>{children}</SessionProvider>
}

export default AuthProvider
