"use client"

import Image from "next/image"
import Link from "next/link"
import { Play } from "lucide-react"
import { formatDuration } from "@/lib/utils/duration"
import type { Video } from "@/lib/types"

interface VideoFeaturedCardProps {
  video: Video
  className?: string
}

/**
 * Mockup ".vf" featured video card: tall thumb-pattern cover with the
 * play badge and duration, title + meta underneath. Used on the /video
 * listing (overlapping the header) and reused wherever one hero video
 * is highlighted.
 */
export function VideoFeaturedCard({ video, className = "" }: VideoFeaturedCardProps) {
  return (
    <Link
      href={`/video/${video.id}`}
      className={`relative z-10 block overflow-hidden rounded-[20px] border border-border bg-[var(--m-surface)] shadow-[0_14px_30px_rgba(5,46,39,0.14)] outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`}
    >
      <div className="relative grid h-[190px] place-items-center overflow-hidden thumb-pattern">
        {video.coverUrl && <Image src={video.coverUrl} alt="" fill className="object-cover" />}
        <span className="relative grid h-[46px] w-[46px] place-items-center rounded-full bg-white/95 text-primary shadow-lg">
          <Play className="ml-0.5 h-5 w-5 fill-current" />
        </span>
        {video.durationSeconds && (
          <span className="absolute bottom-2 right-2 rounded-md bg-[#052E27]/85 px-2 py-0.5 text-[11px] font-semibold text-white">
            {formatDuration(video.durationSeconds)}
          </span>
        )}
      </div>
      <span className="block p-3.5">
        <span className="block text-[15px] font-bold leading-snug">{video.title}</span>
        <span className="mt-1 block text-xs text-muted-foreground">
          {video.categories[0] ?? "Elimu"}
          {video.durationSeconds ? ` · ${formatDuration(video.durationSeconds)}` : ""}
        </span>
      </span>
    </Link>
  )
}
