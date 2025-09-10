"use client"
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then(res => res.json())

export function useParentProfile() {
  const { data, error, isLoading, mutate } = useSWR('/api/parent/profile', fetcher)
  return {
    profile: data?.profile,
    isLoading,
    error,
    mutate,
  }
}

export async function updateParentProfile(payload: Record<string, any>) {
  const res = await fetch('/api/parent/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  const data = await res.json()
  return data
}

export async function deleteParentAccount() {
  const res = await fetch('/api/parent/profile', { method: 'DELETE' })
  return res.json()
}
