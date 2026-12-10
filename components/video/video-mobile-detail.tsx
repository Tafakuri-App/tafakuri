"use client"

import { useEffect, useRef, useState } from "react"
import { Copy, Download, Expand, Loader2, PictureInPicture2, Play, Share2 } from "lucide-react"
import Image from "next/image"
import type { Video } from "@/lib/types"
import { formatDuration } from "@/lib/utils/duration"
import { useToast } from "@/hooks/use-toast"
import { copyToClipboard, shareOrCopy } from "@/lib/utils/share"
import { downloadFile } from "@/lib/utils/download"
import { claimVideo, releaseVideo } from "@/lib/video/playback-store"
import { VideoDescription } from "@/components/video/video-description"

type FullscreenVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void
  webkitRequestFullscreen?: () => void
}

/** Mobile-only video detail card: featured-card style player under the header, with expand, PiP and copy-link actions. */
export function VideoMobileDetail({ video }: { video: Video }) {
  const { toast } = useToast()
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [downloading, setDownloading] = useState(false)

  // Adopt the shared persistent <video> so playback (and PiP) survives
  // navigating away from this page; release parks it on <body> instead.
  useEffect(() => {
    const container = containerRef.current
    if (!container || !video.fileUrl) return
    const player = claimVideo(container, { id: video.id, fileUrl: video.fileUrl, poster: video.coverUrl }, "aspect-video h-full w-full")
    videoRef.current = player
    return () => {
      videoRef.current = null
      releaseVideo(container)
    }
  }, [video])

  const toggleFullscreen = () => {
    const player = videoRef.current as FullscreenVideo | null
    if (!player) return
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      return
    }
    if (player.requestFullscreen) {
      void player.requestFullscreen()
    } else if (typeof player.webkitEnterFullscreen === "function") {
      player.webkitEnterFullscreen()
    } else if (typeof player.webkitRequestFullscreen === "function") {
      player.webkitRequestFullscreen()
    } else {
      toast({ title: "Kivinjari hakitumii upanuzi wa skrini" })
    }
  }

  const togglePip = async () => {
    const player = videoRef.current
    if (!player) return
    if (typeof document === "undefined" || !document.pictureInPictureEnabled || typeof player.requestPictureInPicture !== "function") {
      toast({ title: "Picture-in-Picture haikungii", description: "Kivinjari hiki hakiungi mkono kioo kidogo." })
      return
    }
    try {
      if (document.pictureInPictureElement === player) await document.exitPictureInPicture()
      else await player.requestPictureInPicture()
    } catch {
      toast({ title: "Picture-in-Picture haikungii", description: "Kivinjari hiki hakiungi mkono kioo kidogo." })
    }
  }

  const handleShare = async () => {
    const result = await shareOrCopy(video.title, `${video.title}\n\n${video.description}`, window.location.href)
    if (result === "copied") toast({ title: "Kiungo kimenakiliwa", description: "Kiungo kimewekwa kwenye clipboard yako" })
    else if (result === "failed") toast({ title: "Imeshindikana kushiriki", description: "Tafadhali jaribu tena baadaye.", variant: "destructive" })
  }

  const handleCopy = async () => {
    const copied = await copyToClipboard(window.location.href)
    toast(copied ? { title: "Kiungo kimenakiliwa", description: "Kiungo kimewekwa kwenye clipboard yako" } : { title: "Imeshindikana kunakili kiungo", variant: "destructive" })
  }

  const handleDownload = async () => {
    if (!video.fileUrl) {
      toast({ title: "Faili la video hii halipo bado." })
      return
    }
    setDownloading(true)
    try {
      await downloadFile(video.fileUrl, video.title)
    } catch (error) {
      toast({ title: "Imeshindikana kupakua", description: error instanceof Error ? error.message : "Tafadhali jaribu tena baadaye.", variant: "destructive" })
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section className="relative z-10 mx-4 -mt-[56px] overflow-hidden rounded-[20px] border border-border bg-[var(--m-surface)] shadow-[0_14px_30px_rgba(5,46,39,0.16)]">
      {video.fileUrl ? (
        <div className="relative bg-black">
          <div ref={containerRef} className="aspect-video w-full" />
          <div className="absolute right-2 top-2 flex gap-2">
            <button
              type="button"
              onClick={() => void togglePip()}
              aria-label="Weka video kwenye kioo kidogo (PiP)"
              className="grid h-9 w-9 place-items-center rounded-full bg-[#052E27]/80 text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Panua video skrini nzima"
              className="grid h-9 w-9 place-items-center rounded-full bg-[#052E27]/80 text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Expand className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
            <div className="relative grid aspect-video place-items-center overflow-hidden thumb-pattern text-white">
              {video.coverUrl && <Image src={video.coverUrl} alt="" fill className="object-cover" />}
          <span className="relative grid h-[46px] w-[46px] place-items-center rounded-full bg-white/95 text-primary shadow-lg">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
          {video.durationSeconds && (
            <span className="absolute bottom-2 right-2 rounded-md bg-[#052E27]/85 px-2 py-0.5 text-[11px] font-semibold">{formatDuration(video.durationSeconds)}</span>
          )}
        </div>
      )}

      <div className="space-y-2.5 p-4">
        <h1 className="text-[17px] font-bold leading-snug">{video.title}</h1>
        <p className="text-xs text-muted-foreground">
          {video.categories[0] ?? "Elimu"}
          {video.durationSeconds ? ` · Dakika ${Math.max(1, Math.floor(video.durationSeconds / 60))}` : ""}
          {` · Mara ${video.downloadCount.toLocaleString()}`}
        </p>
        <p className="text-[12.5px] font-semibold text-foreground/80">Na {video.author}{video.publishedYear ? ` · ${video.publishedYear}` : ""}</p>
        <VideoDescription description={video.description} />
        <div className="flex gap-2 pt-1.5">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--m-chokaa)] px-1.5 text-[11px] font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Share2 className="h-3.5 w-3.5" />
            Shiriki
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--m-chokaa)] px-1.5 text-[11px] font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Copy className="h-3.5 w-3.5" />
            Nakili kiungo
          </button>
          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={downloading}
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--m-chokaa)] px-1.5 text-[11px] font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
          >
            {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Pakua
          </button>
        </div>
      </div>
    </section>
  )
}
