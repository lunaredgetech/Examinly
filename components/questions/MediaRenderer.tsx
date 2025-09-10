"use client"

import React from "react"
import Image from "next/image"
import { Play, Pause, Volume2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { QuestionMedia } from "@/types/question"

interface MediaRendererProps {
  media: QuestionMedia[]
  className?: string
}

export function MediaRenderer({ media, className }: MediaRendererProps) {
  const [playingAudio, setPlayingAudio] = React.useState<string | null>(null)
  const audioRef = React.useRef<HTMLAudioElement>(null)

  const handleAudioPlay = (mediaId: string, audioUrl: string) => {
    if (playingAudio === mediaId) {
      audioRef.current?.pause()
      setPlayingAudio(null)
    } else {
      if (audioRef.current) {
        audioRef.current.src = audioUrl
        audioRef.current.play()
        setPlayingAudio(mediaId)
      }
    }
  }

  const handleAudioEnded = () => {
    setPlayingAudio(null)
  }

  if (!media || media.length === 0) return null

  return (
    <div className={`space-y-4 ${className}`}>
      <audio 
        ref={audioRef} 
        onEnded={handleAudioEnded}
        className="hidden"
      />
      
      {media.map((item) => (
        <Card key={item.id} className="overflow-hidden">
          <CardContent className="p-4">
            {item.type === "IMAGE" && (
              <div className="relative">
                <Image
                  src={item.url}
                  alt={item.alt || item.filename}
                  width={600}
                  height={400}
                  className="rounded-lg object-contain w-full h-auto max-h-96"
                />
                {item.caption && (
                  <p className="text-sm text-muted-foreground mt-2 text-center">
                    {item.caption}
                  </p>
                )}
              </div>
            )}

            {item.type === "AUDIO" && (
              <div className="flex items-center space-x-4 p-4 bg-muted rounded-lg">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleAudioPlay(item.id, item.url)}
                >
                  {playingAudio === item.id ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </Button>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <Volume2 className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{item.filename}</span>
                  </div>
                  {item.caption && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {item.caption}
                    </p>
                  )}
                </div>
              </div>
            )}

            {item.type === "VIDEO" && (
              <div className="relative">
                <video
                  controls
                  className="w-full rounded-lg"
                  style={{ maxHeight: "400px" }}
                >
                  <source src={item.url} type={item.mimeType} />
                  Your browser does not support the video tag.
                </video>
                {item.caption && (
                  <p className="text-sm text-muted-foreground mt-2 text-center">
                    {item.caption}
                  </p>
                )}
              </div>
            )}

            {item.type === "DOCUMENT" && (
              <div className="flex items-center space-x-4 p-4 bg-muted rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary">{item.mimeType}</Badge>
                    <span className="text-sm font-medium">{item.filename}</span>
                  </div>
                  {item.caption && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {item.caption}
                    </p>
                  )}
                  {item.size && (
                    <p className="text-xs text-muted-foreground">
                      Size: {(item.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  )}
                </div>
                <Button
                  variant="outline"
                  onClick={() => window.open(item.url, '_blank')}
                >
                  View Document
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default MediaRenderer
