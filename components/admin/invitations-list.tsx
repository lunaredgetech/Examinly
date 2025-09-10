import React, { useState, useEffect } from "react"
import { format } from "date-fns"
import { Role } from "@prisma/client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "@/hooks/use-toast"

type Invitation = {
  id: string
  email: string
  role: Role
  createdAt: string
  expires: string
  used: boolean
  invitationLink?: string
}

export function InvitationsList() {
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchInvitations = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/admin/invitations")
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch invitations")
      }
      
      setInvitations(data.data.invitations)
    } catch (error) {
      console.error("Error fetching invitations:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch invitations",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchInvitations()
  }, [])

  const handleResendInvitation = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/invitations/${id}/resend`, {
        method: "POST",
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to resend invitation")
      }
      
      toast({
        title: "Invitation resent",
        description: "The invitation has been resent successfully",
      })
      
      // Update the list
      fetchInvitations()
    } catch (error) {
      console.error("Error resending invitation:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to resend invitation",
        variant: "destructive",
      })
    }
  }

  const handleRevokeInvitation = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/invitations/${id}`, {
        method: "DELETE",
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to revoke invitation")
      }
      
      toast({
        title: "Invitation revoked",
        description: "The invitation has been revoked successfully",
      })
      
      // Update the list
      fetchInvitations()
    } catch (error) {
      console.error("Error revoking invitation:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to revoke invitation",
        variant: "destructive",
      })
    }
  }

  const handleCopyLink = (link: string) => {
    navigator.clipboard.writeText(link)
    toast({
      title: "Copied!",
      description: "Invitation link copied to clipboard",
    })
  }

  const isExpired = (expiryDate: string) => {
    return new Date(expiryDate) < new Date()
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Sent Invitations</CardTitle>
        <CardDescription>
          Manage invitations you've sent to users
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-6">Loading invitations...</div>
        ) : invitations.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            No invitations have been sent yet
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Sent On</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invitations.map((invitation) => (
                <TableRow key={invitation.id}>
                  <TableCell>{invitation.email}</TableCell>
                  <TableCell>
                    <Badge variant={invitation.role === Role.SUPER_ADMIN ? "destructive" : "default"}>
                      {invitation.role === Role.SUPER_ADMIN ? "Super Admin" : "Examiner"}
                    </Badge>
                  </TableCell>
                  <TableCell>{format(new Date(invitation.createdAt), "PPP")}</TableCell>
                  <TableCell>{format(new Date(invitation.expires), "PPP")}</TableCell>
                  <TableCell>
                    {invitation.used ? (
                      <Badge variant="outline">Used</Badge>
                    ) : isExpired(invitation.expires) ? (
                      <Badge variant="destructive">Expired</Badge>
                    ) : (
                      <Badge variant="success">Active</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      {!invitation.used && !isExpired(invitation.expires) && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => invitation.invitationLink && handleCopyLink(invitation.invitationLink)}
                          >
                            Copy Link
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleResendInvitation(invitation.id)}
                          >
                            Resend
                          </Button>
                        </>
                      )}
                      {!invitation.used && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRevokeInvitation(invitation.id)}
                        >
                          Revoke
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="mt-4 flex justify-end">
          <Button onClick={fetchInvitations} variant="outline">
            Refresh
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
