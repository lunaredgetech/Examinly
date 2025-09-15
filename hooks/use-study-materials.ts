import useSWR, { mutate } from 'swr'
import { toast } from '@/hooks/use-toast'

// Fetcher function for SWR
const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data?.error || 'Failed to load')
  }
  return res.json()
}

// Custom hook for study materials with optimized SWR configuration
export function useStudyMaterials(apiPath: string) {
  const { data, error, isLoading, mutate: mutateMaterials } = useSWR(
    apiPath,
    fetcher,
    {
      // Revalidate every 5 minutes in the background
      refreshInterval: 5 * 60 * 1000,
      // Revalidate when window gets focus (user comes back to tab)
      revalidateOnFocus: true,
      // Revalidate when reconnecting (network reconnection)
      revalidateOnReconnect: true,
      // Keep previous data while loading new data (smooth UX)
      keepPreviousData: true,
      // Dedupe requests within 2 seconds
      dedupingInterval: 2000,
      // Retry on error with exponential backoff
      errorRetryCount: 3,
      errorRetryInterval: 1000,
      // Show cached data immediately, then revalidate in background
      revalidateIfStale: true,
      // Handle errors gracefully
      onError: (err) => {
        console.error('Study materials fetch error:', err)
        toast({
          title: 'Failed to load study materials',
          description: err.message,
          variant: 'destructive',
        })
      },
    }
  )

  // Extract items from response (handle different API response formats)
  const items = data?.items ?? data?.studyMaterials ?? []

  return {
    items,
    isLoading,
    error,
    // Manual refresh function
    refresh: mutateMaterials,
    // Global refresh function for cache invalidation
    refreshAll: () => mutate(key => typeof key === 'string' && key.includes('/study-materials')),
  }
}

// Hook for individual study material (for future use)
export function useStudyMaterial(id: string, apiPath: string) {
  const { data, error, isLoading, mutate: mutateMaterial } = useSWR(
    id ? `${apiPath}/${id}` : null,
    fetcher,
    {
      refreshInterval: 10 * 60 * 1000, // 10 minutes for individual items
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      keepPreviousData: true,
      dedupingInterval: 5000,
      errorRetryCount: 3,
      onError: (err) => {
        console.error('Study material fetch error:', err)
        toast({
          title: 'Failed to load study material',
          description: err.message,
          variant: 'destructive',
        })
      },
    }
  )

  return {
    material: data?.item ?? data,
    isLoading,
    error,
    refresh: mutateMaterial,
  }
}

// Global function to invalidate all study materials cache
export const invalidateStudyMaterialsCache = () => {
  mutate(key => typeof key === 'string' && key.includes('/study-materials'))
}