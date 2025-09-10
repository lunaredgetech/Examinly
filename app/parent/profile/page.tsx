"use client"
import React, { useState, useEffect } from "react"
import { useParentProfile, updateParentProfile } from "@/hooks/use-parent-profile"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Skeleton } from '@/components/ui/skeleton'
import { deleteParentAccount } from "@/hooks/use-parent-profile"
import { useRouter } from "next/navigation"

export default function ParentProfilePage() {
  const { profile, isLoading, error, mutate } = useParentProfile()
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    if (profile) setForm({ name: profile.name ?? '', email: profile.email ?? '', phone: profile.phone ?? '' })
  }, [profile])

  useEffect(() => {
    if (profile) {
      setEmailNotifications(!!profile.emailNotifications)
      setSmsNotifications(!!profile.smsNotifications)
    }
  }, [profile])

  async function onSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      const res = await updateParentProfile(form)
      if (res?.profile) {
        mutate()
        setMessage('Saved')
        setEditing(false)
      } else if (res?.error) {
        setMessage(res.error)
      } else {
        setMessage('Unexpected response')
      }
    } catch (err) {
      setMessage('Save failed')
    } finally {
      setSaving(false)
      setTimeout(() => setMessage(null), 3000)
    }
  }

  function onCancel() {
    if (profile) setForm({ name: profile.name ?? '', email: profile.email ?? '', phone: profile.phone ?? '' })
    setEditing(false)
    setMessage(null)
  }

  const [emailNotifications, setEmailNotifications] = useState(false)
  const [smsNotifications, setSmsNotifications] = useState(false)

  async function onToggleNotifications() {
    setSaving(true)
    setMessage(null)
    try {
      const res = await updateParentProfile({ emailNotifications, smsNotifications })
      if (res?.profile) {
        mutate()
        setMessage('Preferences updated')
      } else if (res?.error) {
        setMessage(res.error)
      }
    } catch (err) {
      setMessage('Update failed')
    } finally {
      setSaving(false)
      setTimeout(() => setMessage(null), 3000)
    }
  }

  async function handleDeleteAccount() {
    const ok = window.confirm('Are you sure you want to permanently delete your account? This action cannot be undone.')
    if (!ok) return
    try {
      const res = await deleteParentAccount()
      if (res?.message) {
        // Redirect to home or logged-out landing
        router.push('/')
      } else if (res?.error) {
        setMessage(res.error)
      }
    } catch (err) {
      setMessage('Delete failed')
    }
  }

  if (isLoading) return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div className="mb-6">
        <Skeleton className="h-8 w-56" />
        <div className="mt-2"><Skeleton className="h-4 w-64" /></div>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between w-full">
                <div>
                  <Skeleton className="h-6 w-40" />
                  <div className="mt-2"><Skeleton className="h-4 w-32" /></div>
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-8 w-20" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            </CardContent>
          </Card>
        </div>
        <div>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-40" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Skeleton className="w-20 h-20 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-48 mb-2" />
                  <Skeleton className="h-3 w-64" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
  if (error) return <div>Error loading profile</div>

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <Heading as="h1" className="mb-6">My Profile</Heading>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between w-full">
                <div>
                  <CardTitle>Personal Information</CardTitle>
                  <div className="text-sm text-muted-foreground">Profile summary</div>
                </div>
                <div className="flex items-center gap-2">
                  {editing ? (
                    <>
                      <Button className="bg-emerald-600 hover:bg-emerald-700 text-white" size="sm" onClick={() => { /* submit via form button */ }} type="submit" form="profile-form">Save</Button>
                      <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
                    </>
                  ) : (
                    <Button className="bg-emerald-600 hover:bg-emerald-700 text-white" size="sm" onClick={() => setEditing(true)}>Edit</Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {!editing ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <div className="text-sm text-muted-foreground">Full name</div>
                    <div className="font-medium">{profile?.name ?? '—'}</div>
                  </div>

                  <div>
                    <div className="text-sm text-muted-foreground">Email</div>
                    <div className="font-medium">{profile?.email ?? '—'}</div>
                  </div>

                  <div>
                    <div className="text-sm text-muted-foreground">Phone</div>
                    <div className="font-medium">{profile?.phone ?? '—'}</div>
                  </div>
                </div>
              ) : (
                <form id="profile-form" onSubmit={onSave} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <label className="block">
                      <div className="text-sm text-muted-foreground">Full name</div>
                      <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full" />
                    </label>
                  </div>

                  <div>
                    <label className="block">
                      <div className="text-sm text-muted-foreground">Email</div>
                      <Input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full" />
                    </label>
                  </div>

                  <div>
                    <label className="block">
                      <div className="text-sm text-muted-foreground">Phone</div>
                      <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full" />
                    </label>
                  </div>

                  <div className="flex items-end">
                    <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
                  </div>
                </form>
              )}

              <div className="mt-4 border-t pt-4">
                <div className="flex items-center gap-4">
                  <img src={profile?.image ?? '/placeholder-user.jpg'} alt="avatar" className="w-20 h-20 rounded-full object-cover" />
                  <div className="flex-1">
                    <div className="text-sm text-muted-foreground">Profile photo</div>
                    <div className="text-sm">Upload a square image (png/jpg) to use as your profile picture.</div>
                    <div className="mt-2 flex items-center gap-2">
                      <input id="avatar" type="file" accept="image/*" onChange={async (e) => {
                          const file = e.target.files?.[0]
                          if (!file) return
                          setSaving(true)
                          setMessage(null)
                          try {
                            const fd = new FormData()
                            fd.append('file', file)
                            const resp = await fetch('/api/parent/profile/avatar', { method: 'POST', body: fd })
                            const data = await resp.json()
                            if (resp.ok && data?.profile) {
                              mutate()
                              setMessage('Profile photo updated')
                            } else if (data?.error) {
                              setMessage(data.error)
                            } else {
                              setMessage('Upload failed')
                            }
                          } catch (err) {
                            setMessage('Upload failed')
                          } finally {
                            setSaving(false)
                            setTimeout(() => setMessage(null), 3000)
                          }
                        }} className="hidden" />
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => { const el = document.getElementById('avatar') as HTMLInputElement | null; el?.click() }}>Upload photo</Button>
                    </div>
                    {message && <div className="mt-2 text-sm text-muted-foreground">{message}</div>}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Your children</CardTitle>
            </CardHeader>
            <CardContent>
              {profile?.students && profile.students.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {profile.students.map((s: any) => (
                    <Card key={s.id} className="p-0">
                      <div className="flex items-center gap-4 p-4">
                        <img src={s.image ?? '/placeholder-user.jpg'} alt="avatar" className="w-14 h-14 rounded-full object-cover" />
                        <div className="flex-1">
                          <div className="font-medium text-sm">{s.name}</div>
                          <div className="text-xs text-muted-foreground">Class: {s.class?.name ?? '—'}</div>
                        </div>
                        <div>
                          <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                            <a href={`/parent/students/${s.id}`}>View</a>
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">You have no linked students yet.</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

