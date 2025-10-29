"use client"
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error('Network response was not ok')
  return res.json()
})

export function useStudentProfile() {
  const { data, error, isLoading, mutate } = useSWR('/api/student/profile', fetcher)
  return {
    profile: data?.profile ?? null,
    isLoading,
    isError: error,
    mutate,
  }
}