"use client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { User, Trash, Eye } from "lucide-react"
import { Skeleton } from '@/components/ui/skeleton'
import { useParentStudents } from '@/hooks/use-parent-data'
import { AddStudentDialog } from '@/components/parent/add-student-dialog'

export default function StudentsPage() {
  const { students, isLoading, mutate } = useParentStudents()

  const handleStudentAdded = () => {
    // Refresh the students list
    mutate()
  }

  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Heading as="h1">Student Management</Heading>
          <p className="text-muted-foreground">
            View, add, and manage your students
          </p>
        </div>
        <AddStudentDialog onStudentAdded={handleStudentAdded} />
      </div>

      <Tabs defaultValue="active" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="active">Active Students</TabsTrigger>
          <TabsTrigger value="pending">Pending Invitations</TabsTrigger>
        </TabsList>
        
        <TabsContent value="active" className="space-y-4">
          {/* Active students list */}
          {isLoading ? (
            // show skeletons shaped like the student cards
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={`skeleton-${i}`} className="border border-border/40">
                <CardContent className="p-4 md:p-6 flex flex-col md:flex-row items-start md:items-center gap-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Skeleton className="w-12 h-12 rounded-full" />
                  </div>
                  <div className="flex-grow">
                    <Skeleton className="h-4 w-48 mb-2" />
                    <Skeleton className="h-3 w-40 mb-2" />
                    <div className="mt-1"><Skeleton className="h-5 w-24" /></div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3 md:mt-0">
                    <Skeleton className="h-9 w-24" />
                    <Skeleton className="h-9 w-24" />
                  </div>
                </CardContent>
              </Card>
            ))
          ) : students.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">No students found.</CardContent>
            </Card>
          ) : (
            students.map((s: any) => (
              <Card key={s.id} className="border border-border/40 hover:border-primary/20 transition-all duration-200">
                <CardContent className="p-4 md:p-6 flex flex-col md:flex-row items-start md:items-center gap-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                    {s.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.image} alt={s.name || 'student'} className="w-12 h-12 object-cover" />
                    ) : (
                      <User className="h-6 w-6 text-primary" />
                    )}
                  </div>
                  <div className="flex-grow">
                    <h3 className="font-medium text-base md:text-lg">{s.name || 'Unnamed student'}</h3>
                    <p className="text-sm text-muted-foreground">{s.email}</p>
                    <div className="mt-1">
                      <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary/10 text-primary hover:bg-primary/20">
                        {s.class?.name ? `Class: ${s.class.name}` : 'No class'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3 md:mt-0">
                    <Button variant="secondary" size="sm" className="h-9 gap-1.5">
                      <Eye className="h-4 w-4" />
                      <span>View Details</span>
                    </Button>
                    <Button variant="destructive" size="sm" className="h-9 gap-1.5">
                      <Trash className="h-4 w-4" />
                      <span>Remove</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
        
        <TabsContent value="pending" className="space-y-4">
          {/* Pending invitations */}
          <Card>
            <CardHeader>
              <CardTitle>Invite Students</CardTitle>
              <CardDescription>
                Send invitations to new students
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-3">
                <input 
                  type="email" 
                  placeholder="student@example.com" 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <Button variant="default" className="whitespace-nowrap">
                  Send Invite
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Pending Invitations</CardTitle>
              <CardDescription>
                Students who have been invited but haven't accepted yet
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col items-center justify-center p-6 text-center">
                <div className="rounded-full bg-muted p-3 mb-3">
                  <User className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">
                  No pending invitations
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  When you invite students, they'll appear here
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
