"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { BookOpen, Clock, Sparkles } from "lucide-react"
import Link from "next/link"

export default function StudentCourses() {
  return (
    <div className="p-6 space-y-6 md:p-8 bg-background min-h-[calc(100vh-4rem)]">
      <Card className="border-none bg-gradient-to-r from-emerald-600 to-emerald-700 text-white overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-semibold font-heading">My Courses</h1>
              <p className="text-emerald-100 max-w-lg">
                Track your progress, access course materials, and complete your assignments.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center py-12">
        <Card className="max-w-lg w-full border-dashed border-2">
          <CardContent className="p-8 md:p-12 text-center space-y-6">
            <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 dark:from-emerald-900/30 dark:to-emerald-800/30 flex items-center justify-center">
              <BookOpen className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            </div>
            
            <div className="space-y-2">
              <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/50 dark:text-amber-300 mb-2">
                <Sparkles className="mr-1 h-3 w-3" />
                Coming Soon
              </Badge>
              <h2 className="text-2xl font-semibold text-foreground">
                Course Management
              </h2>
              <p className="text-muted-foreground max-w-md mx-auto">
                We&apos;re working hard to bring you a comprehensive course management system. 
                Soon you&apos;ll be able to track your enrolled courses, view progress, and access learning materials all in one place.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Stay tuned for updates!</span>
            </div>

            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                In the meantime, check out your{" "}
                <Link href="/student/exams" className="text-emerald-600 hover:underline font-medium">
                  upcoming exams
                </Link>{" "}
                or browse{" "}
                <Link href="/student/study-materials" className="text-emerald-600 hover:underline font-medium">
                  study materials
                </Link>
                .
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
