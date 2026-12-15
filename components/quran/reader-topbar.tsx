"use client"

import Link from "next/link"
import { ChevronLeft, Settings } from "lucide-react"
import type { Surah } from "@/lib/types"
import type { ReciterOption } from "@/lib/quran/catalog"

interface ReaderTopbarProps {
  surah: Surah
  /** Current mushaf page, when known. */
  page: number | null
  /** Juz (1-30) of the current position. */
  juz: number
  reciter: ReciterOption
  /** Open the "Chagua Msomaji" settings sheet. */
  onOpenSheet: () => void
}

/**
 * ".rtb" reader topbar for the Mus'haf view (mockup 12/13): back, surah
 * title with "Ukurasa N · Juzu J", the qari pill and the settings gear.
 * Shown at both breakpoints — it replaces the hero on mobile.
 */
export function ReaderTopbar({ surah, page, juz, reciter, onOpenSheet }: ReaderTopbarProps) {
  return (
    <div className="-mx-4 flex items-center gap-2.5 bg-[#052E27] px-4 pb-3 pt-2 text-white lg:-mx-6 lg:px-6">
      <Link
        href="/quran"
        aria-label="Rudi kwenye orodha ya sura"
        className="tap grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
      >
        <ChevronLeft aria-hidden="true" className="h-5 w-5" strokeWidth={2.4} />
      </Link>

      <div className="min-w-0 flex-1 text-center">
        <b className="font-fraunces block truncate text-[17px] leading-tight">{surah.name}</b>
        <span className="block truncate text-[11.5px] text-[#A9C9BF]">
          {page !== null && `Ukurasa ${page} · `}
          Juzu {juz}
        </span>
      </div>

      <button
        type="button"
        onClick={onOpenSheet}
        aria-label={`Msomaji: ${reciter.name}. Badilisha`}
        className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#C8A04A] py-1.5 pl-1.5 pr-3 text-[12px] font-bold text-[#052E27] outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <span
          aria-hidden="true"
          className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#052E27] text-[10px] font-bold text-[#E4C375]"
        >
          {reciter.initials}
        </span>
        <span className="max-w-[84px] truncate">{reciter.short}</span>
      </button>

      <button
        type="button"
        onClick={onOpenSheet}
        aria-label="Mipangilio ya kusoma"
        className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
      >
        <Settings aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
      </button>
    </div>
  )
}
