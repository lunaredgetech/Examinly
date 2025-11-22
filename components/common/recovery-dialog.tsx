'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AlertCircle, Clock } from 'lucide-react'
import { getTimeAgo, formatTimestamp } from '@/lib/auto-save-storage'

interface RecoveryDialogProps {
  open: boolean
  onRestore: () => void
  onDiscard: () => void
  timestamp: number
  title?: string
  description?: string
}

export function RecoveryDialog({
  open,
  onRestore,
  onDiscard,
  timestamp,
  title = "Unsaved Changes Found",
  description = "We found unsaved changes from your previous session. Would you like to restore them?"
}: RecoveryDialogProps) {
  const [isRestoring, setIsRestoring] = useState(false)
  const [isDiscarding, setIsDiscarding] = useState(false)

  const handleRestore = async () => {
    setIsRestoring(true)
    try {
      await onRestore()
    } finally {
      setIsRestoring(false)
    }
  }

  const handleDiscard = async () => {
    setIsDiscarding(true)
    try {
      await onDiscard()
    } finally {
      setIsDiscarding(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/20">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-500" />
            </div>
            <div className="flex-1">
              <DialogTitle className="text-left">{title}</DialogTitle>
              <DialogDescription className="text-left mt-2">
                {description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <div className="my-4 rounded-lg border bg-muted/50 p-4">
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Last saved:</span>
            <span className="font-medium">{getTimeAgo(timestamp)}</span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {formatTimestamp(timestamp)}
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={handleDiscard}
            disabled={isRestoring || isDiscarding}
            className="w-full sm:w-auto"
          >
            {isDiscarding ? 'Discarding...' : 'Discard'}
          </Button>
          <Button
            onClick={handleRestore}
            disabled={isRestoring || isDiscarding}
            className="w-full sm:w-auto"
          >
            {isRestoring ? 'Restoring...' : 'Restore Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
