'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Check, ChevronsUpDown, Search, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'

interface Course {
  id: string
  name: string
  code: string
  color?: string
}

interface OptimizedCourseDropdownProps {
  gradeId: string
  courseId: string
  onCourseChange: (courseId: string) => void
  disabled?: boolean
  placeholder?: string
}

// Enhanced cache with TTL and invalidation
class CourseCache {
  private cache = new Map<string, { data: Course[], timestamp: number }>()
  private readonly TTL = 5 * 60 * 1000 // 5 minutes

  get(gradeId: string): Course[] | null {
    const entry = this.cache.get(gradeId)
    if (!entry) return null
    
    if (Date.now() - entry.timestamp > this.TTL) {
      this.cache.delete(gradeId)
      return null
    }
    
    return entry.data
  }

  set(gradeId: string, data: Course[]): void {
    this.cache.set(gradeId, { data, timestamp: Date.now() })
  }

  invalidate(gradeId?: string): void {
    if (gradeId) {
      this.cache.delete(gradeId)
    } else {
      this.cache.clear()
    }
  }
}

const courseCache = new CourseCache()

// Virtualized Course List Component for large datasets
interface VirtualizedCourseListProps {
  courses: Course[]
  selectedCourseId: string
  onSelectCourse: (courseId: string, courseName: string) => void
  searchTerm: string
}

function VirtualizedCourseList({ courses, selectedCourseId, onSelectCourse, searchTerm }: VirtualizedCourseListProps) {
  const filteredCourses = useMemo(() => {
    if (!searchTerm) return courses
    
    const term = searchTerm.toLowerCase()
    return courses.filter(course => 
      course.name.toLowerCase().includes(term) || 
      course.code.toLowerCase().includes(term)
    )
  }, [courses, searchTerm])

  // For large lists (>100 items), we'd implement virtual scrolling here
  // For now, we'll use a simpler approach with search filtering
  const displayCourses = filteredCourses.slice(0, 100) // Limit to first 100 for performance

  return (
    <CommandGroup>
      {displayCourses.length === 0 ? (
        <CommandEmpty>
          {searchTerm ? 'No courses found matching your search.' : 'No courses available.'}
        </CommandEmpty>
      ) : (
        displayCourses.map((course) => (
          <CommandItem
            key={course.id}
            value={course.id}
            onSelect={() => onSelectCourse(course.id, course.name)}
            className="cursor-pointer"
          >
            <div className="flex items-center w-full">
              <div
                className="w-3 h-3 rounded-full mr-3 flex-shrink-0"
                style={{ backgroundColor: course.color || '#3B82F6' }}
              />
              <div className="flex-1">
                <div className="font-medium">{course.name}</div>
                <div className="text-sm text-muted-foreground">{course.code}</div>
              </div>
              <Check
                className={cn(
                  "ml-2 h-4 w-4 flex-shrink-0",
                  selectedCourseId === course.id ? "opacity-100" : "opacity-0"
                )}
              />
            </div>
          </CommandItem>
        ))
      )}
      {filteredCourses.length > 100 && (
        <div className="p-2 text-sm text-muted-foreground text-center border-t">
          Showing first 100 of {filteredCourses.length} courses. Use search to narrow results.
        </div>
      )}
    </CommandGroup>
  )
}

export function OptimizedCourseDropdown({
  gradeId,
  courseId,
  onCourseChange,
  disabled = false,
  placeholder = "Select course/subject"
}: OptimizedCourseDropdownProps) {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const selectedCourse = useMemo(() => 
    courses.find(c => c.id === courseId), 
    [courses, courseId]
  )

  const fetchCourses = useCallback(async (gradeId: string) => {
    // Check cache first
    const cachedCourses = courseCache.get(gradeId)
    if (cachedCourses) {
      setCourses(cachedCourses)
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/admin/courses?gradeId=${gradeId}`)
      if (response.ok) {
        const data = await response.json()
        const courseList = data.courses || []
        setCourses(courseList)
        // Cache the results
        courseCache.set(gradeId, courseList)
      } else {
        console.error('Failed to fetch courses:', response.status)
        setCourses([])
      }
    } catch (error) {
      console.error('Error fetching courses:', error)
      setCourses([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Debounced grade change effect
  useEffect(() => {
    if (!gradeId) {
      setCourses([])
      return
    }

    const timeoutId = setTimeout(() => {
      fetchCourses(gradeId)
    }, 100) // 100ms debounce

    return () => clearTimeout(timeoutId)
  }, [gradeId, fetchCourses])

  // Listen for course changes from other components
  useEffect(() => {
    const handleCourseChange = (event: CustomEvent) => {
      const { gradeId: changedGradeId } = event.detail || {}
      if (changedGradeId === gradeId) {
        // Invalidate cache and refetch
        courseCache.invalidate(gradeId)
        fetchCourses(gradeId)
      }
    }

    window.addEventListener('courses:changed', handleCourseChange as EventListener)
    return () => {
      window.removeEventListener('courses:changed', handleCourseChange as EventListener)
    }
  }, [gradeId, fetchCourses])

  const handleSelectCourse = useCallback((courseId: string, courseName: string) => {
    onCourseChange(courseId)
    setOpen(false)
    setSearchTerm('') // Reset search when selecting
  }, [onCourseChange])

  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <div className="text-xs text-muted-foreground">Loading courses...</div>
      </div>
    )
  }

  // Use regular Select for small lists, Command for large lists
  if (courses.length <= 20) {
    return (
      <Select
        value={courseId}
        onValueChange={onCourseChange}
        disabled={disabled || !gradeId}
      >
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {courses.map((course) => (
            <SelectItem key={course.id} value={course.id}>
              <div className="flex items-center space-x-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: course.color || '#3B82F6' }}
                />
                <span>{course.name} ({course.code})</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  // Use Command with search for large lists
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled || !gradeId}
        >
          {selectedCourse ? (
            <div className="flex items-center space-x-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: selectedCourse.color || '#3B82F6' }}
              />
              <span className="truncate">{selectedCourse.name}</span>
            </div>
          ) : (
            placeholder
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput
            placeholder="Search courses..."
            value={searchTerm}
            onValueChange={setSearchTerm}
            className="h-9"
          />
          <div className="max-h-60 overflow-auto">
            <VirtualizedCourseList
              courses={courses}
              selectedCourseId={courseId}
              onSelectCourse={handleSelectCourse}
              searchTerm={searchTerm}
            />
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// Export cache invalidation function for external use
export const invalidateCoursesCache = (gradeId?: string) => {
  courseCache.invalidate(gradeId)
}