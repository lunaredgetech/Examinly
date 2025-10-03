"use client"
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error('Network response was not ok')
  return res.json()
})

export function useParentStudents() {
  const { data, error, mutate } = useSWR('/api/parent/students', fetcher)
  return {
    students: data?.students ?? [],
    isLoading: !error && !data,
    isError: error,
    mutate,
  }
}

export function useParentExams() {
  const { data, error } = useSWR('/api/parent/exams', fetcher)
  return {
    exams: data?.exams ?? [],
    isLoading: !error && !data,
    isError: error,
  }
}
