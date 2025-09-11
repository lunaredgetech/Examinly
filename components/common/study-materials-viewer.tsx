"use client"

import React from 'react'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FileText } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'

export default function StudyMaterialsViewer({ apiPath }: { apiPath: string }) {
  const pathname = typeof window !== 'undefined' ? window.location.pathname : undefined
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => { fetchItems() }, [apiPath])

  const fetchItems = async () => {
    setLoading(true)
    try {
      const res = await fetch(apiPath)
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.error || 'Failed to load')
      }
      const data = await res.json()
      setItems(data?.items ?? data?.studyMaterials ?? [])
    } catch (e) {
      console.error('StudyMaterialsViewer fetch error', e)
      toast({ title: 'Error', description: (e as any)?.message || 'Failed to load study materials', variant: 'destructive' })
      setItems([])
    } finally { setLoading(false) }
  }

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{[...Array(6)].map((_,i)=>(<div key={i} className="rounded-lg border bg-card p-6"><Skeleton className="h-6 w-3/4" /></div>))}</div></div>

  const filtered = items.filter(i => (i.title || '').toLowerCase().includes(search.toLowerCase()) || ((i.description || '') as string).toLowerCase().includes(search.toLowerCase()))

  // compute contextual base for detail links: admin/parent/student or root
  const computeDetailHref = (id: string) => {
    try {
      const p = typeof window !== 'undefined' ? window.location.pathname : ''
      if (p.includes('/admin')) return `/admin/study-materials/${id}`
      if (p.includes('/parent')) return `/parent/study-materials/${id}`
      if (p.includes('/student')) return `/student/study-materials/${id}`
      return `/study-materials/${id}`
    } catch (e) { return `/study-materials/${id}` }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Study Materials</h1>
          <p className="text-muted-foreground">Materials uploaded by your institution</p>
        </div>
      </div>

      <div>
        <Input placeholder="Search materials..." value={search} onChange={(e) => setSearch((e.target as HTMLInputElement).value)} className="mb-4" />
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
                        <Link href={computeDetailHref(item.id)} className="flex items-center gap-1">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span>View details</span>
                        </Link>
                      </Button>
                    )}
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
