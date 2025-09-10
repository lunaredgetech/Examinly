"use client"

import React from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { UserPlus } from "lucide-react"

export function InvitationsSummary({ invitationCount = 0 }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Pending Invitations</CardTitle>
        <CardDescription>Active invitations waiting for registration</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{invitationCount}</div>
      </CardContent>
      <CardFooter>
        <Link href="/admin/dashboard/invitations" passHref>
          <Button variant="outline" className="w-full" size="sm">
            <UserPlus className="mr-2 h-4 w-4" />
            Manage Invitations
          </Button>
        </Link>
      </CardFooter>
    </Card>
  )
}
