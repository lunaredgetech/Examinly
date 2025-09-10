'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'
import Link from 'next/link'

export function StudyMaterialsList() {
  const [items, setItems] = useState<any[]>([])
  const [grades, setGrades] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState('all')
  const [courseFilter, setCourseFilter] = useState('all')

  useEffect(() => { fetchData() }, [])
  useEffect(() => { fetchItems() }, [gradeFilter, courseFilter])

  const fetchData = async () => { await Promise.all([fetchGrades(), fetchItems()]) }

  const fetchGrades = async () => {
    try {
      const res = await fetch('/api/admin/grades')
      if (res.ok) setGrades((await res.json()).grades)
    } catch (e) { toast({ title: 'Error', description: 'Failed to load grades', variant: 'destructive' }) }
  }

  const fetchItems = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (gradeFilter !== 'all') params.append('gradeId', gradeFilter)
      if (courseFilter !== 'all') params.append('courseId', courseFilter)
      const url = `/api/admin/study-materials${params.toString() ? `?${params.toString()}` : ''}`
      const res = await fetch(url)
      if (res.ok) setItems((await res.json()).items)
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to load study materials', variant: 'destructive' })
    } finally { setLoading(false) }
  }

  if (loading) return <div className="space-y-6"><Skeleton className="h-8 w-48" /><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{[...Array(6)].map((_,i)=>(<div key={i} className="rounded-lg border bg-card p-6"><Skeleton className="h-6 w-3/4" /></div>))}</div></div>

  const filtered = items.filter(i => i.title.toLowerCase().includes(search.toLowerCase()) || (i.description || '').toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Study Materials</h1>
          <p className="text-muted-foreground">Upload and manage books and notes for students</p>
        </div>
        <Button asChild>
          <Link href="/admin/study-materials/create">Create Material</Link>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Input placeholder="Search materials..." className="pl-10" value={search} onChange={(e)=>setSearch(e.target.value)} />
        </div>
        <Select value={gradeFilter} onValueChange={setGradeFilter}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Filter by grade" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Grades</SelectItem>
            {grades.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(item => (
          <Card key={item.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle className="text-lg">{item.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground line-clamp-3">{item.description}</p>
              <div className="mt-4 flex justify-between items-center">
                <div className="text-sm text-muted-foreground">{item.course?.name || item.grade?.name || item.class?.name}</div>
                <div className="flex items-center gap-3">
                  {item.fileUrl ? (
                    <a href={item.fileUrl} target="_blank" rel="noreferrer" className="text-sm underline">Open</a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const w = window.open('', '_blank')
                          if (w) {
                            const bodyHtml = item.content || item.description || ''
                            const html = `<!doctype html><html><head><meta charset="utf-8"><title>${(item.title||'').replace(/"/g,'')}</title></head><body><h1>${item.title || ''}</h1><div>${bodyHtml}</div></body></html>`
                            w.document.write(html)
                            w.document.close()
                          }
                        } catch (e) { console.error('Preview open failed', e) }
                      }}
                      className="text-sm underline"
                    >
                      Preview
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 flex justify-between items-center text-xs text-muted-foreground">
                <div>{item.creator?.name || item.creator?.email || ''}</div>
                <div>{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
