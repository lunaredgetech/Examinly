"use client"

import type React from "react"
import type { Session } from "next-auth"
import { SessionProvider } from "next-auth/react"

type Props = {
  children: React.ReactNode
  session?: Session | null
}

export function AuthProvider({ children, session }: Props) {
  return (
    <SessionProvider 
      session={session ?? undefined}
      // Force session refresh when window regains focus to prevent stale sessions
      refetchOnWindowFocus={true}
      // Periodically refetch session every 5 minutes to keep it fresh
      refetchInterval={5 * 60}
      // Refetch session when user becomes active after being away
      refetchWhenOffline={false}
    >
      {children}
    </SessionProvider>
  )
}

export default AuthProvider
