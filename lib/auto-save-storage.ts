/**
 * Auto-Save Storage Utility
 * 
 * Provides automatic progress preservation for exam builder and student exams.
 * Saves work to localStorage to prevent data loss from internet disconnection,
 * accidental page closure, or browser crashes.
 */

export interface AutoSaveData<T = any> {
  data: T
  timestamp: number
  version: number
}

const STORAGE_VERSION = 1
const AUTO_SAVE_PREFIX = 'autosave_'

/**
 * Save data to localStorage with timestamp and version
 */
export function saveToLocalStorage<T>(key: string, data: T): boolean {
  try {
    const autoSaveData: AutoSaveData<T> = {
      data,
      timestamp: Date.now(),
      version: STORAGE_VERSION,
    }
    
    localStorage.setItem(`${AUTO_SAVE_PREFIX}${key}`, JSON.stringify(autoSaveData))
    return true
  } catch (error) {
    console.error('Failed to save to localStorage:', error)
    
    // Handle quota exceeded error
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      console.warn('localStorage quota exceeded. Attempting to clear old auto-saves...')
      clearOldAutoSaves(7) // Clear saves older than 7 days
      
      // Try again after clearing
      try {
        const autoSaveData: AutoSaveData<T> = {
          data,
          timestamp: Date.now(),
          version: STORAGE_VERSION,
        }
        localStorage.setItem(`${AUTO_SAVE_PREFIX}${key}`, JSON.stringify(autoSaveData))
        return true
      } catch (retryError) {
        console.error('Failed to save even after clearing old data:', retryError)
        return false
      }
    }
    
    return false
  }
}

/**
 * Load data from localStorage
 */
export function loadFromLocalStorage<T>(key: string): AutoSaveData<T> | null {
  try {
    const stored = localStorage.getItem(`${AUTO_SAVE_PREFIX}${key}`)
    if (!stored) return null
    
    const parsed = JSON.parse(stored) as AutoSaveData<T>
    
    // Check if data is too old (older than 7 days)
    const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000
    if (Date.now() - parsed.timestamp > sevenDaysInMs) {
      console.warn('Auto-save data is older than 7 days, ignoring...')
      removeFromLocalStorage(key)
      return null
    }
    
    return parsed
  } catch (error) {
    console.error('Failed to load from localStorage:', error)
    return null
  }
}

/**
 * Remove data from localStorage
 */
export function removeFromLocalStorage(key: string): void {
  try {
    localStorage.removeItem(`${AUTO_SAVE_PREFIX}${key}`)
  } catch (error) {
    console.error('Failed to remove from localStorage:', error)
  }
}

/**
 * Check if auto-save data exists
 */
export function hasAutoSave(key: string): boolean {
  try {
    return localStorage.getItem(`${AUTO_SAVE_PREFIX}${key}`) !== null
  } catch (error) {
    return false
  }
}

/**
 * Get human-readable time ago string
 */
export function getTimeAgo(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`
  return 'just now'
}

/**
 * Clear all auto-save data older than specified days
 */
export function clearOldAutoSaves(daysOld: number = 7): number {
  try {
    const cutoffTime = Date.now() - (daysOld * 24 * 60 * 60 * 1000)
    let cleared = 0
    
    const keysToRemove: string[] = []
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(AUTO_SAVE_PREFIX)) {
        try {
          const stored = localStorage.getItem(key)
          if (stored) {
            const parsed = JSON.parse(stored) as AutoSaveData<any>
            if (parsed.timestamp < cutoffTime) {
              keysToRemove.push(key)
            }
          }
        } catch (e) {
          // Invalid data, add to removal list
          keysToRemove.push(key)
        }
      }
    }
    
    keysToRemove.forEach(key => {
      localStorage.removeItem(key)
      cleared++
    })
    
    console.log(`Cleared ${cleared} old auto-save entries`)
    return cleared
  } catch (error) {
    console.error('Failed to clear old auto-saves:', error)
    return 0
  }
}

/**
 * Create a debounced function with a cancel() method
 */
export interface DebouncedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): void
  cancel: () => void
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): DebouncedFunction<T> {
  let timeoutId: NodeJS.Timeout | null = null
  
  const debounced = function(this: any, ...args: Parameters<T>) {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }
    
    timeoutId = setTimeout(() => {
      func.apply(this, args)
      timeoutId = null
    }, delay)
  } as DebouncedFunction<T>

  debounced.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId)
      timeoutId = null
    }
  }

  return debounced
}

/**
 * Format timestamp to readable date string
 */
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  })
}
