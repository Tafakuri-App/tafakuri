"use client"

import Image from "next/image"
import Link from "next/link"
import { Play } from "lucide-react"
import type { YoutubeChannel } from "@/lib/types"

interface YoutubeChannelFeaturedCardProps {
  channel: YoutubeChannel
  className?: string
}

/**
 * YouTube-tab hero that mirrors VideoFeaturedCard: the first channel is
 * promoted to a header-overlapping featured card so both tabs open with
 * the same "first item at the top" layout.
 */
export function YoutubeChannelFeaturedCard({ channel, className = "" }: YoutubeChannelFeaturedCardProps) {
  return (
    <Link
      href={`/video/youtube/${channel.id}`}
      className={`relative z-10 block overflow-hidden rounded-[20px] border border-border bg-[var(--m-surface)] shadow-[0_14px_30px_rgba(5,46,39,0.14)] outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`}
    >
      <span className="relative grid h-[190px] place-items-center overflow-hidden thumb-pattern">
        {channel.coverUrl && <Image src={channel.coverUrl} alt="" fill sizes="100vw" className="object-cover" />}
        <span className="relative grid h-[46px] w-[46px] place-items-center rounded-full bg-white/95 text-primary shadow-lg">
          <Play className="ml-0.5 h-5 w-5 fill-current" />
        </span>
        {channel.categories[0] && (
          <span className="absolute bottom-2 right-2 rounded-md bg-[#052E27]/85 px-2 py-0.5 text-[11px] font-semibold text-white">
            {channel.categories[0]}
          </span>
        )}
      </span>
      <span className="block p-3.5">
        <span className="block text-[15px] font-bold leading-snug">{channel.name}</span>
        <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">{channel.description}</span>
      </span>
    </Link>
  )
}
