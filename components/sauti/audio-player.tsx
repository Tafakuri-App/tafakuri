"use client"

import { Headphones } from "lucide-react"

interface AudioPlayerProps {
  fileUrl: string
}

export function AudioPlayer({ fileUrl }: AudioPlayerProps) {
  return (
    <div className="flex flex-col items-center gap-4 py-6 max-lg:gap-3 max-lg:py-2">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted max-lg:h-14 max-lg:w-14 max-lg:bg-white/10">
        <Headphones className="h-9 w-9 text-muted-foreground max-lg:h-6 max-lg:w-6 max-lg:text-[#F3E7C6]" />
      </div>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio controls className="w-full accent-[#C8A04A]" src={fileUrl} preload="metadata">
        Kivinjari chako hakitumii uchezaji wa sauti.
      </audio>
    </div>
  )
}
