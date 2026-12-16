"use client"

import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import type { Surah } from "@/lib/types"
import type { ReaderView } from "@/hooks/use-reader-settings"

interface ReaderHeroProps {
  surah: Surah
  view: ReaderView
  onViewChange: (view: ReaderView) => void
}

/**
 * Mobile dark hero above the reader (mockup 11 ".ph.s"): back link, surah
 * title + Arabic name, "Aya N · Makki" line and the Aya kwa Aya / Mus'haf /
 * Skrini nzima segmented switch. Desktop uses the page header + settings bar.
 */
export function ReaderHero({ surah, view, onViewChange }: ReaderHeroProps) {
  const segBtn = (value: ReaderView, label: string) => (
    <button
      type="button"
      onClick={() => onViewChange(value)}
      aria-pressed={view === value}
      className={`flex-1 rounded-[10px] px-2 py-2.5 text-[12.5px] font-bold transition-colors ${
        view === value ? "bg-[#C8A04A] text-[#052E27]" : "text-[#C9DDD6]"
      }`}
    >
      {label}
    </button>
  )

  return (
    <header className="star-pattern -mx-4 bg-[#052E27] px-4 pb-[22px] pt-3 text-white lg:hidden">
      <Link
        href="/quran"
        className="tap inline-flex min-h-9 items-center gap-1.5 text-[13px] font-semibold text-[#C9DDD6]"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Rudi kwenye Sura
      </Link>

      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-fraunces text-[30px] font-bold leading-[1.15]">{surah.name}</h1>
          <p className="mt-1 text-[13.5px] text-[#C9DDD6]">
            Aya {surah.numberOfVerses} · {surah.revelationType}
          </p>
        </div>
        <span
          dir="rtl"
          aria-hidden="true"
          className="arabic-text shrink-0 text-[46px] leading-[1.4] text-[#E4C375]"
        >
          {surah.arabicName}
        </span>
      </div>

      {/* Mockup ".seg": dark glass segmented control, gold active pill */}
      <div
        role="group"
        aria-label="Mtazamo wa kusoma"
        className="mt-3.5 flex rounded-[14px] border border-[#C8A04A]/40 bg-white/10 p-1"
      >
        {segBtn("card", "Aya kwa Aya")}
        {segBtn("mushaf", "Mus'haf")}
        {segBtn("focus", "Skrini nzima")}
      </div>
    </header>
  )
}
