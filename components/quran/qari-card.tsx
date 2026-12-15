"use client"

import { ChevronDown, Play } from "lucide-react"
import type { ReciterOption } from "@/lib/quran/catalog"

interface QariCardProps {
  reciter: ReciterOption
  /** Open the "Chagua Msomaji" settings sheet. */
  onOpen: () => void
  /** Start reciting the whole surah from the first ayah. */
  onPlaySurah: () => void
  className?: string
}

/**
 * ".qb" msomaji card under the mobile hero (mockup 11): gold initials
 * avatar, reciter name that opens the picker sheet, and the gold
 * "Cheza Sura" pill. Mobile-only — desktop keeps the settings bar.
 */
export function QariCard({ reciter, onOpen, onPlaySurah, className = "" }: QariCardProps) {
  return (
    <div
      className={`flex items-center gap-3 rounded-[18px] border border-[var(--m-line)] bg-[var(--m-surface)] p-2.5 shadow-[0_10px_24px_rgba(5,46,39,0.12)] ${className}`}
    >
      <div
        aria-hidden="true"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[15px] font-bold text-[#052E27]"
        style={{ background: "linear-gradient(135deg, #E4C375, #B38A35)" }}
      >
        {reciter.initials}
      </div>

      <div className="min-w-0 flex-1">
        <small className="block text-[11px] text-[var(--m-ink-soft)]">Msomaji</small>
        <button
          type="button"
          onClick={onOpen}
          aria-label="Badilisha msomaji"
          className="tap flex w-full min-w-0 items-center gap-1 text-left"
        >
          <b className="truncate text-[14.5px] font-bold text-[var(--m-ink)]">{reciter.name}</b>
          <ChevronDown
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-[var(--m-ink-soft)]"
            strokeWidth={2.4}
          />
        </button>
      </div>

      <button
        type="button"
        onClick={onPlaySurah}
        className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#C8A04A] px-3.5 py-2.5 text-[12.5px] font-bold text-[#052E27] outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Play aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor" />
        Cheza Sura
      </button>
    </div>
  )
}
