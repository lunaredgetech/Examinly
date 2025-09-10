"use client"

import React, { useState } from "react"
import { InviteUserForm } from "@/components/admin/invite-user-form"
import { InvitationsList } from "@/components/admin/invitations-list"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function AdminInvitationsPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-6">Manage Admin/Examiner Invitations</h1>
      
      <Tabs defaultValue="send" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="send">Send Invitation</TabsTrigger>
          <TabsTrigger value="manage">Manage Invitations</TabsTrigger>
        </TabsList>
        
        <TabsContent value="send">
          <InviteUserForm />
        </TabsContent>
        
        <TabsContent value="manage">
          <InvitationsList />
        </TabsContent>
      </Tabs>
    </div>
  )
}
