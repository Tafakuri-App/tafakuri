"use client"

import { useEffect, useRef } from "react"
import type { Video } from "@/lib/types"
import { claimVideo, releaseVideo } from "@/lib/video/playback-store"

/**
 * Desktop player. Adopts the shared persistent <video> element (see
 * lib/video/playback-store.ts) so playback and Picture-in-Picture survive
 * navigating away from the page.
 */
export function VideoPlayer({ video }: { video: Video }) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container || !video.fileUrl) return
    const player = claimVideo(container, { id: video.id, fileUrl: video.fileUrl, poster: video.coverUrl }, "h-full w-full")
    if (player) {
      player.setAttribute("aria-label", video.title)
      player.title = video.title
    }
    return () => releaseVideo(container)
  }, [video])

  return (
    <div ref={containerRef} className="aspect-video w-full overflow-hidden rounded-lg border bg-muted" />
  )
}
