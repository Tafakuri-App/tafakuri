"use client"

import { useRouter, usePathname } from "next/navigation"
import { Pause, Play, X } from "lucide-react"
import { usePlayback } from "@/hooks/use-playback"
import { playback } from "@/lib/sauti/playback-store"
import { formatDuration } from "@/lib/utils/duration"

/**
 * Persistent bottom play card. Mounted once in the root layout so the
 * mini player survives navigation between pages; tapping the card body
 * opens the audio's page (/sauti/[id]). Mobile-only (lg:hidden) to keep
 * desktop layouts unchanged, docked above the bottom nav.
 */
export function GlobalAudioCard() {
  const router = useRouter()
  const pathname = usePathname()
  const { track, playing, currentTime, duration } = usePlayback()

  // The /sauti pages render their own players — no duplicate card there.
  const onSautiPage = pathname === "/sauti" || pathname.startsWith("/sauti/")
  if (!track || onSautiPage) return null

  const total = duration || track.durationSeconds || 0
  const percent = total > 0 ? Math.min(100, (currentTime / total) * 100) : 0

  return (
    <div
      className="fixed inset-x-3 z-40 lg:hidden"
      style={{ bottom: "calc(92px + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="flex items-center gap-3 rounded-[18px] border border-[#C8A04A]/35 bg-[#052E27] p-2.5 text-white shadow-[0_10px_24px_rgba(5,46,39,0.35)]">
        <button
          type="button"
          onClick={() => void playback.togglePlay(track)}
          aria-label={playing ? `Sitisha ${track.title}` : `Cheza ${track.title}`}
          className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full bg-[#C8A04A] text-[#052E27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
        </button>
        <button
          type="button"
          onClick={() => router.push(`/sauti/${track.id}`)}
          aria-label={`Fungua ukurasa wa sauti ${track.title}`}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#052E27] rounded-md"
        >
          <span className="block line-clamp-1 text-[13px] font-bold">{track.title}</span>
          <span className="block text-[11px] text-[#A9C9BF]">
            {playing ? "Inacheza" : "Imesimamishwa"} · {formatDuration(Math.floor(currentTime))} / {formatDuration(Math.floor(total))}
          </span>
          <span
            role="progressbar"
            aria-label={`Maendeleo ya ${track.title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percent)}
            className="mt-1 block h-[3px] rounded-full bg-white/20"
          >
            <span className="block h-full rounded-full bg-[#C8A04A]" style={{ width: `${percent}%` }} />
          </span>
        </button>
        <button
          type="button"
          onClick={() => playback.stop()}
          aria-label={`Funga kicheza sauti ${track.title}`}
          className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full text-[#A9C9BF] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
