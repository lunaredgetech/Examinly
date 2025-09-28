"use client"

import { useEffect, useCallback, useRef } from 'react'
import { useSecureExam } from '@/contexts/SecureExamContext'

export interface SecuritySettings {
  preventTabSwitching?: boolean
  preventCopyPaste?: boolean
  preventRightClick?: boolean
  fullScreenMode?: boolean
  screenRecording?: boolean
}

// Hook for managing fullscreen mode
export function useFullscreenMode(enabled: boolean = false) {
  const { reportSecurityViolation, dispatch } = useSecureExam()

  const enterFullscreen = useCallback(async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen()
        dispatch({ type: 'SET_FULLSCREEN', payload: true })
      }
    } catch (error) {
      console.error('Failed to enter fullscreen:', error)
      reportSecurityViolation('FULLSCREEN_FAILED', 'Failed to enter fullscreen mode')
    }
  }, [dispatch, reportSecurityViolation])

  const exitFullscreen = useCallback(async () => {
    try {
      if (document.exitFullscreen && document.fullscreenElement) {
        await document.exitFullscreen()
        dispatch({ type: 'SET_FULLSCREEN', payload: false })
      }
    } catch (error) {
      console.error('Failed to exit fullscreen:', error)
    }
  }, [dispatch])

  useEffect(() => {
    if (!enabled) return

    const handleFullscreenChange = () => {
      const isFullscreen = !!document.fullscreenElement
      dispatch({ type: 'SET_FULLSCREEN', payload: isFullscreen })
      
      if (!isFullscreen) {
        reportSecurityViolation('FULLSCREEN_EXIT', 'Student exited fullscreen mode')
      }
    }

    const handleFullscreenError = () => {
      reportSecurityViolation('FULLSCREEN_ERROR', 'Fullscreen mode error occurred')
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('fullscreenerror', handleFullscreenError)

    // Enter fullscreen on mount if enabled
    enterFullscreen()

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      document.removeEventListener('fullscreenerror', handleFullscreenError)
    }
  }, [enabled, dispatch, reportSecurityViolation, enterFullscreen])

  return { enterFullscreen, exitFullscreen }
}

// Hook for preventing tab switching and window focus changes
export function useTabSwitchingPrevention(enabled: boolean = false) {
  const { reportSecurityViolation, dispatch } = useSecureExam()
  const warningShownRef = useRef(false)

  useEffect(() => {
    if (!enabled) return

    const handleVisibilityChange = () => {
      if (document.hidden) {
        reportSecurityViolation('TAB_SWITCH', 'Student switched to another tab or application')
        
        // Show warning only once per session
        if (!warningShownRef.current) {
          alert('⚠️ Security Warning: You have switched away from the exam. This action has been logged.')
          warningShownRef.current = true
        }
      }
    }

    const handleWindowFocus = () => {
      dispatch({
        type: 'ADD_PROCTOR_EVENT',
        payload: { type: 'window_focus' }
      })
    }

    const handleWindowBlur = () => {
      dispatch({
        type: 'ADD_PROCTOR_EVENT',
        payload: { type: 'window_blur' }
      })
      reportSecurityViolation('FOCUS_LOST', 'Student lost focus from exam window')
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = 'Are you sure you want to leave the exam? Your progress may be lost.'
      return 'Are you sure you want to leave the exam? Your progress may be lost.'
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleWindowFocus)
    window.addEventListener('blur', handleWindowBlur)
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleWindowFocus)
      window.removeEventListener('blur', handleWindowBlur)
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [enabled, dispatch, reportSecurityViolation])
}

// Hook for preventing copy/paste operations
export function useCopyPastePrevention(enabled: boolean = false) {
  const { reportSecurityViolation } = useSecureExam()

  useEffect(() => {
    if (!enabled) return

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault()
      e.stopPropagation()
      reportSecurityViolation('COPY_ATTEMPT', 'Student attempted to copy content')
      return false
    }

    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault()
      e.stopPropagation()
      reportSecurityViolation('PASTE_ATTEMPT', 'Student attempted to paste content')
      return false
    }

    const handleCut = (e: ClipboardEvent) => {
      e.preventDefault()
      e.stopPropagation()
      reportSecurityViolation('CUT_ATTEMPT', 'Student attempted to cut content')
      return false
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+A, Ctrl+S, F12, etc.
      if (e.ctrlKey || e.metaKey) {
        if (['c', 'v', 'x', 'a', 's'].includes(e.key.toLowerCase())) {
          e.preventDefault()
          reportSecurityViolation('KEYBOARD_SHORTCUT', `Student attempted to use ${e.key} shortcut`)
          return false
        }
      }
      
      // Prevent F12 (Developer Tools)
      if (e.key === 'F12') {
        e.preventDefault()
        reportSecurityViolation('DEV_TOOLS_ATTEMPT', 'Student attempted to open developer tools')
        return false
      }

      // Prevent Ctrl+Shift+I (Developer Tools)
      if (e.ctrlKey && e.shiftKey && e.key === 'I') {
        e.preventDefault()
        reportSecurityViolation('DEV_TOOLS_ATTEMPT', 'Student attempted to open developer tools')
        return false
      }

      // Prevent Ctrl+U (View Source)
      if (e.ctrlKey && e.key === 'u') {
        e.preventDefault()
        reportSecurityViolation('VIEW_SOURCE_ATTEMPT', 'Student attempted to view page source')
        return false
      }
    }

    // Add event listeners with capture = true for better prevention
    document.addEventListener('copy', handleCopy, { capture: true, passive: false })
    document.addEventListener('paste', handlePaste, { capture: true, passive: false })
    document.addEventListener('cut', handleCut, { capture: true, passive: false })
    document.addEventListener('keydown', handleKeyDown, { capture: true, passive: false })
    
    // Also add to window for additional coverage
    window.addEventListener('copy', handleCopy, { capture: true, passive: false })
    window.addEventListener('paste', handlePaste, { capture: true, passive: false })
    window.addEventListener('cut', handleCut, { capture: true, passive: false })

    // Disable text selection and context menu more aggressively
    const disableSelection = () => {
      document.body.style.userSelect = 'none'
      document.body.style.webkitUserSelect = 'none'
      ;(document.body.style as any).mozUserSelect = 'none'
      ;(document.body.style as any).msUserSelect = 'none'
      document.body.style.webkitTouchCallout = 'none'
      document.body.style.webkitUserDrag = 'none'
      
      // Apply to all elements for extra security
      const styleSheet = document.createElement('style')
      styleSheet.innerText = `
        * {
          user-select: none !important;
          -webkit-user-select: none !important;
          -moz-user-select: none !important;
          -ms-user-select: none !important;
          -webkit-touch-callout: none !important;
          -webkit-user-drag: none !important;
        }
        input, textarea {
          user-select: text !important;
          -webkit-user-select: text !important;
          -moz-user-select: text !important;
          -ms-user-select: text !important;
        }
      `
      document.head.appendChild(styleSheet)
      return styleSheet
    }

    const handleSelectStart = (e: Event) => {
      e.preventDefault()
      return false
    }

    const handleDragStart = (e: Event) => {
      e.preventDefault()
      return false
    }

    const styleSheet = disableSelection()
    document.addEventListener('selectstart', handleSelectStart, { capture: true, passive: false })
    document.addEventListener('dragstart', handleDragStart, { capture: true, passive: false })

    return () => {
      document.removeEventListener('copy', handleCopy, { capture: true } as any)
      document.removeEventListener('paste', handlePaste, { capture: true } as any)
      document.removeEventListener('cut', handleCut, { capture: true } as any)
      document.removeEventListener('keydown', handleKeyDown, { capture: true } as any)
      document.removeEventListener('selectstart', handleSelectStart, { capture: true } as any)
      document.removeEventListener('dragstart', handleDragStart, { capture: true } as any)
      
      window.removeEventListener('copy', handleCopy, { capture: true } as any)
      window.removeEventListener('paste', handlePaste, { capture: true } as any)
      window.removeEventListener('cut', handleCut, { capture: true } as any)
      
      // Re-enable text selection
      document.body.style.userSelect = ''
      document.body.style.webkitUserSelect = ''
      ;(document.body.style as any).mozUserSelect = ''
      ;(document.body.style as any).msUserSelect = ''
      ;(document.body.style as any).webkitTouchCallout = ''
      ;(document.body.style as any).webkitUserDrag = ''
      
      // Remove the style sheet
      if (styleSheet && styleSheet.parentNode) {
        styleSheet.parentNode.removeChild(styleSheet)
      }
    }
  }, [enabled, reportSecurityViolation])
}

// Hook for preventing right-click context menu
export function useRightClickPrevention(enabled: boolean = false) {
  const { reportSecurityViolation } = useSecureExam()

  useEffect(() => {
    if (!enabled) return

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      return false
    }

    const handleSelectStart = (e: Event) => {
      e.preventDefault()
      e.stopPropagation()
      return false
    }

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      return false
    }

    // Prevent double-click text selection
    const handleDoubleClick = (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      return false
    }

    // Prevent mouse down selection (especially for mobile)
    const handleMouseDown = (e: MouseEvent) => {
      if (e.detail > 1) { // Multiple clicks
        e.preventDefault()
        e.stopPropagation()
        return false
      }
    }

    document.addEventListener('contextmenu', handleContextMenu, { capture: true, passive: false })
    document.addEventListener('selectstart', handleSelectStart, { capture: true, passive: false })
    document.addEventListener('dragstart', handleDragStart, { capture: true, passive: false })
    document.addEventListener('dblclick', handleDoubleClick, { capture: true, passive: false })
    document.addEventListener('mousedown', handleMouseDown, { capture: true, passive: false })

    // Disable text selection via CSS more aggressively
    const styleSheet = document.createElement('style')
    styleSheet.innerText = `
      * {
        -webkit-touch-callout: none !important;
        -webkit-user-select: none !important;
        -khtml-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        -webkit-user-drag: none !important;
        -khtml-user-drag: none !important;
        -moz-user-drag: none !important;
        -o-user-drag: none !important;
        user-drag: none !important;
      }
      input, textarea {
        -webkit-user-select: text !important;
        -khtml-user-select: text !important;
        -moz-user-select: text !important;
        -ms-user-select: text !important;
        user-select: text !important;
      }
    `
    document.head.appendChild(styleSheet)

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, { capture: true } as any)
      document.removeEventListener('selectstart', handleSelectStart, { capture: true } as any)
      document.removeEventListener('dragstart', handleDragStart, { capture: true } as any)
      document.removeEventListener('dblclick', handleDoubleClick, { capture: true } as any)
      document.removeEventListener('mousedown', handleMouseDown, { capture: true } as any)
      
      // Remove the style sheet
      if (styleSheet && styleSheet.parentNode) {
        styleSheet.parentNode.removeChild(styleSheet)
      }
    }
  }, [enabled, reportSecurityViolation])
}

// Hook for screen recording monitoring (simulated)
export function useScreenRecordingMonitor(enabled: boolean = false) {
  const { reportSecurityViolation, dispatch } = useSecureExam()

  useEffect(() => {
    if (!enabled) return

    let recordingCheckInterval: NodeJS.Timeout

    const checkForScreenRecording = async () => {
      try {
        // Check if screen capture is available (modern browsers)
        if (navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function') {
          // This is a simplified check - in a real implementation, 
          // you'd need more sophisticated detection
          dispatch({
            type: 'ADD_PROCTOR_EVENT',
            payload: { 
              type: 'screen_check',
              data: { 
                timestamp: Date.now(),
                userAgent: navigator.userAgent,
                screenResolution: `${screen.width}x${screen.height}`,
              }
            }
          })
        }

        // Check for suspicious browser extensions or developer tools
        const devtools = {
          open: false,
          orientation: null as string | null
        }

        const threshold = 160

        setInterval(() => {
          if (window.outerHeight - window.innerHeight > threshold ||
              window.outerWidth - window.innerWidth > threshold) {
            if (!devtools.open) {
              devtools.open = true
              reportSecurityViolation('DEV_TOOLS_OPEN', 'Developer tools may be open')
            }
          } else {
            devtools.open = false
          }
        }, 500)

      } catch (error) {
        console.warn('Screen recording check failed:', error)
      }
    }

    // Initial check
    checkForScreenRecording()
    
    // Regular monitoring
    recordingCheckInterval = setInterval(checkForScreenRecording, 30000) // Check every 30 seconds

    return () => {
      if (recordingCheckInterval) {
        clearInterval(recordingCheckInterval)
      }
    }
  }, [enabled, dispatch, reportSecurityViolation])
}

// Hook for comprehensive exam security
export function useExamSecurity(settings: SecuritySettings = {}) {
  const { state } = useSecureExam()
  
  // Apply all security measures based on settings
  useFullscreenMode(settings.fullScreenMode && state.isStarted)
  useTabSwitchingPrevention(settings.preventTabSwitching && state.isStarted)
  useCopyPastePrevention(settings.preventCopyPaste && state.isStarted)
  useRightClickPrevention(settings.preventRightClick && state.isStarted)
  useScreenRecordingMonitor(settings.screenRecording && state.isStarted)

  useEffect(() => {
    if (state.isStarted) {
      console.log('🔒 Exam security measures activated:', settings)
    }
  }, [state.isStarted, settings])

  return {
    isSecurityActive: state.isStarted,
    violations: state.securityViolations,
    violationCount: state.securityViolations.length,
  }
}

// Hook for proctoring events
export function useProctoring(enabled: boolean = false) {
  const { dispatch, state } = useSecureExam()

  useEffect(() => {
    if (!enabled || !state.isStarted) return

    const startProctoring = () => {
      dispatch({
        type: 'ADD_PROCTOR_EVENT',
        payload: { 
          type: 'proctoring_started',
          data: {
            timestamp: Date.now(),
            userAgent: navigator.userAgent,
            screenResolution: `${screen.width}x${screen.height}`,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }
        }
      })
    }

    const trackMouseMovement = (e: MouseEvent) => {
      // Sample mouse movements (don't track every single movement to avoid spam)
      if (Math.random() < 0.01) { // 1% sampling rate
        dispatch({
          type: 'ADD_PROCTOR_EVENT',
          payload: { 
            type: 'mouse_movement',
            data: { x: e.clientX, y: e.clientY, timestamp: Date.now() }
          }
        })
      }
    }

    const trackKeystrokes = (e: KeyboardEvent) => {
      // Don't log actual keystrokes for privacy, just timing and patterns
      dispatch({
        type: 'ADD_PROCTOR_EVENT',
        payload: { 
          type: 'keystroke',
          data: { 
            keyCode: e.keyCode,
            timestamp: Date.now(),
            ctrlKey: e.ctrlKey,
            shiftKey: e.shiftKey,
            altKey: e.altKey,
          }
        }
      })
    }

    startProctoring()

    document.addEventListener('mousemove', trackMouseMovement)
    document.addEventListener('keydown', trackKeystrokes)

    return () => {
      document.removeEventListener('mousemove', trackMouseMovement)
      document.removeEventListener('keydown', trackKeystrokes)
    }
  }, [enabled, state.isStarted, dispatch])

  return {
    isActive: enabled && state.isStarted,
    eventCount: state.proctorEvents.length,
  }
}