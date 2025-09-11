'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { MoreVertical, Edit, Trash2 } from 'lucide-react'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Card } from '@/components/ui/card'
import { FileText } from 'lucide-react'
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
  const [deletingId, setDeletingId] = useState<string | null>(null)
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
          <Card key={item.id} className="hover:shadow-sm transition-shadow">
            <div className="flex items-start space-x-3 p-4">
              <div className="flex-shrink-0 mt-1 text-muted-foreground">
                <FileText className="h-6 w-6" />
              </div>

              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-medium text-sm">{item.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.description}</p>
                  </div>
                  <div className="ml-4 flex flex-col items-end gap-2">
                    {item.fileUrl ? (
                      <a href={item.fileUrl} target="_blank" rel="noreferrer" className="text-sm underline">Open</a>
                    ) : (
                      <Button asChild variant="link" size="sm">
                        <Link href={`/admin/study-materials/${item.id}`} className="flex items-center gap-1">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span>View details</span>
                        </Link>
                      </Button>
                    )}

                    <div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" aria-label="More actions">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem asChild>
                            <Link href={`/admin/study-materials/${item.id}/edit`} className="flex items-center gap-2">
                              <Edit className="h-4 w-4" />
                              Edit
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={() => setDeletingId(item.id)} className="flex items-center gap-2 text-destructive">
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>

                      {/* Delete confirmation dialog controlled by state */}
                      <AlertDialog open={deletingId === item.id} onOpenChange={(open) => { if (!open) setDeletingId(null) }}>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete study material?</AlertDialogTitle>
                            <AlertDialogDescription>This action cannot be undone. Are you sure you want to delete "{item.title}"?</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction asChild>
                              <Button
                                variant="destructive"
                                onClick={async () => {
                                  try {
                                    const res = await fetch(`/api/admin/study-materials/${item.id}`, { method: 'DELETE' })
                                    if (res.ok) {
                                      toast({ title: 'Deleted', description: 'Study material deleted' })
                                      fetchItems()
                                    } else {
                                      const data = await res.json().catch(() => ({}))
                                      toast({ title: 'Error', description: data?.error || 'Failed to delete', variant: 'destructive' })
                                    }
                                  } catch (e) {
                                    toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' })
                                  } finally {
                                    setDeletingId(null)
                                  }
                                }}
                              >
                                Delete
                              </Button>
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <div>
                    <div className="text-xs text-muted-foreground">{item.course?.name ?? ''}</div>
                    <div className="text-xxs text-muted-foreground mt-0.5">
                      {item.grade?.name ? `Grade: ${item.grade.name}` : ''}{item.class?.name ? `${item.grade?.name ? ' • ' : ''}Class: ${item.class.name}` : ''}
                    </div>
                  </div>
                  <div>{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</div>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
