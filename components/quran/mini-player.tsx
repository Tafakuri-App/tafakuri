"use client"

import { useSyncExternalStore } from "react"
import { Pause, Play, SkipBack, SkipForward } from "lucide-react"
import { ayahPlayer } from "@/lib/quran/ayah-player"
import type { ReciterOption } from "@/lib/quran/catalog"

interface MiniPlayerProps {
  surahName: string
  /** Position ayah shown in the header line ("Aya N kati ya Y"). */
  verseNumber: number | null
  verseCount: number
  reciter: ReciterOption
  speed: number
  isPlaying: boolean
  onToggle: () => void
  onPrev: () => void
  onNext: () => void
}

/**
 * Fixed ".mp" mini-player (mockup 11): initials avatar, position line
 * ("Aya N kati ya Y"), reciter + speed, prev / play / next transport and a
 * seekable gold progress bar. Sits above the bottom nav on mobile.
 */
export function MiniPlayer({
  surahName,
  verseNumber,
  verseCount,
  reciter,
  speed,
  isPlaying,
  onToggle,
  onPrev,
  onNext,
}: MiniPlayerProps) {
  const progress = useSyncExternalStore(
    ayahPlayer.subscribeProgress,
    ayahPlayer.getProgressSnapshot,
    ayahPlayer.getProgressSnapshot,
  )

  const seekFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0 || progress.duration <= 0) return
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    ayahPlayer.seek(ratio * progress.duration)
  }

  return (
    <div className="fixed inset-x-3 bottom-[92px] z-[60] rounded-[20px] border border-[#C8A04A]/40 bg-[#052E27] px-3.5 py-2.5 text-white shadow-[0_10px_24px_rgba(5,46,39,0.4)] lg:inset-x-6 lg:bottom-6">
      <div className="flex items-center gap-2.5">
        <div
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[13px] font-bold text-[#052E27]"
          style={{ background: "linear-gradient(135deg, #E4C375, #B38A35)" }}
        >
          {reciter.initials}
        </div>

        <div className="min-w-0 flex-1">
          <b className="block truncate text-[13px] font-bold">
            {surahName}
            {verseNumber !== null && ` · Aya ${verseNumber} kati ya ${verseCount}`}
          </b>
          <span className="block truncate text-[11px] text-[#A9C9BF]">
            {reciter.name} · Kasi {speed}x
          </span>
        </div>

        <button
          type="button"
          onClick={onPrev}
          aria-label="Aya iliyotangulia"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
        >
          <SkipBack aria-hidden="true" className="h-[18px] w-[18px]" fill="currentColor" />
        </button>

        <button
          type="button"
          onClick={onToggle}
          aria-label={isPlaying ? "Simamisha" : "Cheza"}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#C8A04A] text-[#052E27] outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-white"
        >
          {isPlaying ? (
            <Pause aria-hidden="true" className="h-4 w-4" fill="currentColor" />
          ) : (
            <Play aria-hidden="true" className="ml-0.5 h-4 w-4" fill="currentColor" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="Aya inayofuata"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
        >
          <SkipForward aria-hidden="true" className="h-[18px] w-[18px]" fill="currentColor" />
        </button>
      </div>

      {/* Seek bar — click/drag to scrub within the current ayah */}
      <div
        role="slider"
        aria-label="Muda wa aya"
        aria-valuemin={0}
        aria-valuemax={Math.round(progress.duration)}
        aria-valuenow={Math.round(progress.currentTime)}
        tabIndex={0}
        onPointerDown={seekFromPointer}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") ayahPlayer.seek(progress.currentTime + 5)
          if (e.key === "ArrowLeft") ayahPlayer.seek(progress.currentTime - 5)
        }}
        className="mt-2 h-[3px] cursor-pointer rounded-full bg-white/20 outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
      >
        <div
          className="h-full rounded-full bg-[#C8A04A]"
          style={{ width: `${progress.percent}%` }}
        />
      </div>
    </div>
  )
}
