"use client"

import React from "react"
import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Calendar, FileText } from "lucide-react"
import Link from "next/link"

interface Result {
  id: string
  examId: string
  title: string | null
  subject: string | null
  date: string | null
  duration: number | null
  totalMarks: number | null
  marksObtained: number | null
  percentage: number | null
  grade: string | null
  student: { id: string, name: string } | null
}

export default function ResultsList({ selectedChildId }: { selectedChildId: string | null }) {
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)


  useEffect(() => {
    setLoading(true)
    const q = selectedChildId && selectedChildId !== 'all' ? `?studentId=${selectedChildId}` : ''
    fetch(`/api/parent/results${q}`)
      .then(r => r.json())
      .then((data) => {
        setResults(data?.results ?? [])
      })
      .catch((err) => {
        console.error('Failed to fetch parent results', err)
        setResults([])
      })
      .finally(() => setLoading(false))
  }, [selectedChildId])

  if (loading) return <div>Loading results...</div>
  if (!results.length) return <div className="text-sm text-muted-foreground">No results available yet.</div>

  return (
    <div className="space-y-3">
      {results.map(r => (
        <div key={r.id} className="flex items-center justify-between p-3 border rounded-lg">
          <div>
            <h3 className="font-medium">{r.title ?? 'Untitled Exam'}</h3>
            <p className="text-sm text-muted-foreground">{r.subject ?? '—'}</p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              <span>{r.date ? new Date(r.date).toLocaleDateString() : '—'}</span>
            </div>
            {r.student && <div className="text-sm text-muted-foreground">Student: {r.student.name}</div>}
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{r.percentage ?? '—'}%</div>
            <div className="text-sm text-muted-foreground">{r.marksObtained ?? '—'} / {r.totalMarks ?? '—'}</div>
            <div className="mt-2">
              <Button size="sm" className="gap-1.5" asChild>
                <Link href={`/parent/results/${r.id}`}>
                  <FileText className="h-4 w-4" />
                  <span>View Details</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
