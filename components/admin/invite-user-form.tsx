import React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Role } from "@prisma/client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/hooks/use-toast"

// Define the form schema
const inviteUserSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  role: z.enum([Role.SUPER_ADMIN, Role.EXAMINER], {
    required_error: "Please select a role",
  }),
})

type InviteUserFormValues = z.infer<typeof inviteUserSchema>

export function InviteUserForm() {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [invitationLink, setInvitationLink] = React.useState<string | null>(null)
  
  // Initialize form
  const form = useForm<InviteUserFormValues>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: {
      email: "",
      role: Role.EXAMINER,
    },
  })
  
  const onSubmit = async (values: InviteUserFormValues) => {
    setIsSubmitting(true)
    setInvitationLink(null)
    
    try {
      const response = await fetch("/api/admin/invitations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to send invitation")
      }
      
      toast({
        title: "Invitation sent successfully",
        description: `An invitation has been sent to ${values.email}`,
      })
      
      // Set the invitation link for display/copy
      setInvitationLink(data.data.invitationLink)
      
      // Reset form
      form.reset()
    } catch (error) {
      console.error("Error sending invitation:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send invitation",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }
  
  const handleCopyLink = () => {
    if (invitationLink) {
      navigator.clipboard.writeText(invitationLink)
      toast({
        title: "Copied!",
        description: "Invitation link copied to clipboard",
      })
    }
  }
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Invite User</CardTitle>
        <CardDescription>
          Send an invitation to a new super admin or examiner
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="example@email.com" {...field} />
                  </FormControl>
                  <FormDescription>
                    The user will receive an invitation link at this email address.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={Role.EXAMINER}>Examiner</SelectItem>
                      <SelectItem value={Role.SUPER_ADMIN}>Super Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Super Admins have full system access including billing. Examiners can create and manage exams.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Sending Invitation..." : "Send Invitation"}
            </Button>
          </form>
        </Form>
        
        {invitationLink && (
          <div className="mt-4 p-3 bg-muted rounded-md">
            <div className="text-sm mb-2">Invitation Link (copy to share):</div>
            <div className="flex items-center gap-2">
              <Input
                value={invitationLink}
                readOnly
                className="text-xs"
              />
              <Button variant="outline" size="sm" onClick={handleCopyLink}>
                Copy
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
