'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { QuestionMedia } from '@/types/question-media'

interface ImageUploadProps {
  questionId?: string
  answerId?: string
  existingMedia?: QuestionMedia[]
  onMediaUpdate?: (media: QuestionMedia[]) => void
  maxFiles?: number
  disabled?: boolean
}

export function ImageUpload({ 
  questionId,
  answerId,
  existingMedia = [], 
  onMediaUpdate,
  maxFiles = 5,
  disabled = false 
}: ImageUploadProps) {
  const [media, setMedia] = useState<QuestionMedia[]>(existingMedia)
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const { toast } = useToast()

  // Sync media state when existingMedia changes (important for edit mode)
  useEffect(() => {
    setMedia(existingMedia)
  }, [existingMedia])

  const handleFiles = useCallback(async (files: FileList) => {
    if (disabled || uploading) return

    const fileArray = Array.from(files)
    const imageFiles = fileArray.filter(file => file.type.startsWith('image/'))

    if (imageFiles.length === 0) {
      toast({
        title: 'Invalid files',
        description: 'Please select image files only.',
        variant: 'destructive'
      })
      return
    }

    if (media.length + imageFiles.length > maxFiles) {
      toast({
        title: 'Too many files',
        description: `Maximum ${maxFiles} images allowed per question.`,
        variant: 'destructive'
      })
      return
    }

    setUploading(true)

    try {
      // Handle uploads with better error handling for partial failures
      const uploadPromises = imageFiles.map(async (file, index) => {
        try {
          const formData = new FormData()
          formData.append('file', file)
          // Send questionId if available - server will determine if it's temporary
          if (questionId) {
            formData.append('questionId', questionId)
          }
          // Send answerId if this is for answer media
          if (answerId) {
            formData.append('answerId', answerId)
          }

          console.log(`[ImageUpload] Uploading file ${index + 1}/${imageFiles.length}:`, {
            fileName: file.name,
            fileSize: file.size,
            questionId,
            answerId
          })

          const response = await fetch('/api/admin/questions/media', {
            method: 'POST',
            body: formData
          })

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}))
            console.error(`[ImageUpload] Upload failed for ${file.name}:`, errorData)
            throw new Error(errorData.error || `Failed to upload ${file.name}`)
          }

          const result = await response.json()
          console.log(`[ImageUpload] Upload successful for ${file.name}:`, result.media)
          return result.media
        } catch (error) {
          console.error(`[ImageUpload] Error uploading ${file.name}:`, error)
          throw error
        }
      })

      // Use Promise.allSettled to handle partial failures gracefully
      const results = await Promise.allSettled(uploadPromises)
      const successfulUploads = results
        .filter((result): result is PromiseFulfilledResult<QuestionMedia> => result.status === 'fulfilled')
        .map(result => result.value)
      
      const failedUploads = results
        .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
        .map(result => result.reason)

      // Update state with successful uploads only
      if (successfulUploads.length > 0) {
        const updatedMedia = [...media, ...successfulUploads]
        setMedia(updatedMedia)
        onMediaUpdate?.(updatedMedia)
      }

      // Show appropriate toast messages
      if (successfulUploads.length > 0 && failedUploads.length === 0) {
        toast({
          title: 'Success',
          description: `${successfulUploads.length} image(s) uploaded successfully.`
        })
      } else if (successfulUploads.length > 0 && failedUploads.length > 0) {
        toast({
          title: 'Partial Success',
          description: `${successfulUploads.length} uploaded, ${failedUploads.length} failed. You can retry failed uploads.`,
          variant: 'default'
        })
      } else if (failedUploads.length > 0) {
        toast({
          title: 'Upload Failed',
          description: `Failed to upload ${failedUploads.length} image(s). Please try again.`,
          variant: 'destructive'
        })
      }
    } catch (error: any) {
      console.error('Upload error:', error)
      toast({
        title: 'Upload failed',
        description: error.message || 'Failed to upload images.',
        variant: 'destructive'
      })
    } finally {
      setUploading(false)
    }
  }, [questionId, media, maxFiles, disabled, uploading, onMediaUpdate, toast])

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files)
    }
  }, [handleFiles])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files)
    }
  }, [handleFiles])

  const handleDelete = async (mediaId: string) => {
    if (disabled) return

    // Check if this is temporary media (starts with 'temp-' or has blob URL)
    const mediaItem = media.find(m => m.id === mediaId)
    const isTemporary = mediaId.startsWith('temp-') || mediaItem?.url?.startsWith('blob:')

    if (isTemporary) {
      // For temporary media, just remove from local state
      // Revoke blob URL if it exists to free memory
      if (mediaItem?.url?.startsWith('blob:')) {
        URL.revokeObjectURL(mediaItem.url)
      }
      
      const updatedMedia = media.filter(m => m.id !== mediaId)
      setMedia(updatedMedia)
      onMediaUpdate?.(updatedMedia)

      toast({
        title: 'Success',
        description: 'Image removed successfully.'
      })
      return
    }

    // For persisted media, delete from server
    try {
      const response = await fetch(`/api/admin/questions/media?mediaId=${mediaId}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Delete failed')
      }

      const updatedMedia = media.filter(m => m.id !== mediaId)
      setMedia(updatedMedia)
      onMediaUpdate?.(updatedMedia)

      toast({
        title: 'Success',
        description: 'Image deleted successfully.'
      })
    } catch (error: any) {
      console.error('Delete error:', error)
      toast({
        title: 'Delete failed',
        description: error.message || 'Failed to delete image.',
        variant: 'destructive'
      })
    }
  }

  const handleUpdateMetadata = async (mediaId: string, alt: string, caption: string) => {
    // Update local state immediately for better UX
    const updatedMedia = media.map(m => 
      m.id === mediaId ? { ...m, alt, caption } : m
    )
    setMedia(updatedMedia)
    onMediaUpdate?.(updatedMedia)

    // Check if this is temporary media
    const isTemporary = mediaId.startsWith('temp-')
    
    if (isTemporary) {
      // For temporary media, only update local state (no server call needed)
      toast({
        title: 'Success',
        description: 'Metadata updated.'
      })
      return
    }

    // For persisted media, update on server
    try {
      const response = await fetch('/api/admin/questions/media', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mediaId,
          alt,
          caption
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Update failed')
      }

      // Success notification is optional since it's a minor update
    } catch (error: any) {
      console.error('Update metadata error:', error)
      // Revert local state on error
      setMedia(media)
      onMediaUpdate?.(media)
      
      toast({
        title: 'Update failed',
        description: error.message || 'Failed to update image metadata.',
        variant: 'destructive'
      })
    }
  }

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div className="space-y-2">
        <Label htmlFor="image-upload">Question Images</Label>
        <div
          className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
            dragActive 
              ? 'border-primary bg-primary/5' 
              : 'border-gray-300 hover:border-gray-400'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            id="image-upload"
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            disabled={disabled || uploading}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
          
          <div className="text-center">
            {uploading ? (
              <div className="flex flex-col items-center space-y-2">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-gray-600">Uploading images...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-2">
                <Upload className="h-8 w-8 text-gray-400" />
                <div className="text-sm text-gray-600">
                  <span className="font-medium text-primary">Click to upload</span> or drag and drop
                </div>
                <p className="text-xs text-gray-500">
                  PNG, JPG, GIF, WebP up to 10MB (max {maxFiles} images)
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Existing Images */}
      {media.length > 0 && (
        <div className="space-y-3">
          <Label>Uploaded Images ({media.length}/{maxFiles})</Label>
          <div className="grid gap-4">
            {media.map((item) => (
              <Card key={item.id} className="p-4">
                <div className="flex gap-4">
                  {/* Image Preview */}
                  <div className="flex-shrink-0">
                    <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
                      {item.url ? (
                        <img
                          src={item.url}
                          alt={item.alt || item.filename}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.style.display = 'none'
                            const parent = target.parentElement
                            if (parent) {
                              parent.innerHTML = '<div class="text-gray-400"><svg class="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clip-rule="evenodd" /></svg></div>'
                            }
                          }}
                        />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                  </div>

                  {/* Image Details */}
                  <div className="flex-1 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-sm">{item.filename}</p>
                        <p className="text-xs text-gray-500">
                          {item.mimeType} • {item.size ? `${Math.round(item.size / 1024)}KB` : 'Unknown size'}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(item.id)}
                        disabled={disabled}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* Alt Text and Caption */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor={`alt-${item.id}`} className="text-xs">Alt Text</Label>
                        <Input
                          id={`alt-${item.id}`}
                          placeholder="Describe the image..."
                          defaultValue={item.alt || ''}
                          disabled={disabled}
                          className="text-sm h-8"
                          onBlur={(e) => handleUpdateMetadata(item.id, e.target.value, item.caption || '')}
                        />
                      </div>
                      <div>
                        <Label htmlFor={`caption-${item.id}`} className="text-xs">Caption</Label>
                        <Input
                          id={`caption-${item.id}`}
                          placeholder="Optional caption..."
                          defaultValue={item.caption || ''}
                          disabled={disabled}
                          className="text-sm h-8"
                          onBlur={(e) => handleUpdateMetadata(item.id, item.alt || '', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}