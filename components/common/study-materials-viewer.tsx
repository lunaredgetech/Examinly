"use client"

import React from 'react'
import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'

export default function StudyMaterialsViewer({ apiPath }: { apiPath: string }) {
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
                        // Open a simple preview window showing content (prefer `content` field) or description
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
