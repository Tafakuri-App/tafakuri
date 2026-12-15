"use client"

import Link from "next/link"
import type { LastRead } from "@/lib/utils/last-read"

/**
 * Mockup ".rc" resume card on /quran: gold gradient card with the last
 * read surah and a scroll-progress bar, overlapping the dark page header
 * (mockup: header pb 74px, card -mt 56px).
 */
export function ResumeCard({ last }: { last: LastRead }) {
  // Verse-level position is the truthful one (scroll percent is a fallback
  // for records saved before verse tracking existed). NOTE: percent is 0-1.
  const hasVerse = typeof last.verseNumber === "number" && typeof last.verseCount === "number" && last.verseCount > 0
  const pct = hasVerse
    ? Math.min(100, Math.max(2, Math.round(((last.verseNumber as number) / (last.verseCount as number)) * 100)))
    : Math.min(100, Math.max(2, Math.round(last.percent * 100)))

  return (
    <Link
      href={`/quran/${last.surahId}?resume=1`}
      className="relative z-10 -mt-[56px] mb-4 block overflow-hidden rounded-[22px] p-[18px] text-[#052E27] shadow-[0_14px_30px_rgba(5,46,39,0.2)] outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
      style={{ background: "linear-gradient(135deg, #D8B25C, #B38A35)" }}
      aria-label={`Endelea kusoma ${last.surahName}`}
    >
      {/* Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-1 select-none font-serif text-[62px] leading-[1.4] opacity-20"
        dir="rtl"
      >
        ﴾قرآن﴿
      </span>

      <small className="text-xs font-bold">ENDELEA KUSOMA</small>
      <span className="font-fraunces mt-0.5 block text-2xl font-bold leading-[1.2]">
        {last.surahName}
      </span>

      {/* Position line: exactly where the reader stopped (mockup 10) */}
      {hasVerse && (
        <span className="mt-0.5 block text-[13px] font-semibold text-[#052E27]/80">
          {typeof last.page === "number" && `Ukurasa ${last.page} · `}
          Aya {last.verseNumber} kati ya {last.verseCount}
        </span>
      )}

      {/* Progress bar */}
      <span className="my-3 block h-1.5 rounded-full bg-[#052E27]/20">
        <span className="block h-full rounded-full bg-[#052E27]" style={{ width: `${pct}%` }} />
      </span>

      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#052E27] px-[18px] py-2 text-[13px] font-bold text-[#F3E7C6]">
        Endelea
        <span aria-hidden="true">→</span>
      </span>
    </Link>
  )
}
