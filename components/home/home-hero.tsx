"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { BookOpen, Moon, Sparkles } from "lucide-react"
import { CalendarDays } from "lucide-react"
import { formatGregorianDateSw, formatHijriDate } from "@/lib/utils/hijri"

/**
 * Mockup 01 "hero": full-bleed night-green band (Usiku) with the gold
 * khatam star pattern, Fraunces welcome, date chips and the two CTA
 * buttons. The daily Aya arch card overlaps its bottom edge (-56px),
 * so the band reserves extra bottom padding.
 */
export function HomeHero({ hijriOffsetDays = 0 }: { hijriOffsetDays?: number }) {
  const [today, setToday] = useState<Date | null>(null)

  useEffect(() => setToday(new Date()), [])

  return (
    <section
      className="star-pattern bg-[#052E27] pb-[74px] pt-2 text-white lg:hidden"
      aria-label="Karibu Tafakuri"
    >
      <div className="mx-auto max-w-md px-4">
        <p className="text-xs text-[#A9C9BF]">Assalamu alaykum</p>
        <h1 className="font-fraunces mt-1 text-[30px] font-bold leading-[1.15]">
          Karibu Tafakuri
        </h1>
        <p className="mt-1.5 max-w-[300px] text-[13.5px] text-[#C9DDD6]">
          Jifunze Qur&apos;ani, Hadith, Dua na maarifa mengine ya Kiislamu kwa Kiswahili.
        </p>

        {/* Date chips — Gregorian + Hijri */}
        <div className="mt-3.5 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A04A]/35 bg-white/[0.09] px-3 py-1.5 text-xs font-semibold text-[#F3E7C6]">
            <CalendarDays className="h-3.5 w-3.5 text-[#F3E7C6]" strokeWidth={2} />
            {today ? formatGregorianDateSw(today) : " "}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A04A]/35 bg-white/[0.09] px-3 py-1.5 text-xs font-semibold text-[#F3E7C6]">
            <Moon className="h-3.5 w-3.5 fill-[#F3E7C6] text-[#F3E7C6]" />
            {today ? formatHijriDate(today, hijriOffsetDays) : " "}
          </span>
        </div>

        {/* CTA row — gold primary + outlined secondary */}
        <div className="mt-4 flex gap-2.5">
          <Link
            href="/quran"
            className="flex h-[46px] flex-1 items-center justify-center gap-2 rounded-[14px] bg-[#C8A04A] text-[13.5px] font-bold text-[#052E27] transition-transform active:scale-[0.98]"
          >
            <BookOpen className="h-[18px] w-[18px]" strokeWidth={2.2} />
            Soma Qur&apos;ani
          </Link>
          <Link
            href="/adhkar"
            className="flex h-[46px] flex-1 items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-white/30 text-[13.5px] font-bold text-white transition-transform active:scale-[0.98]"
          >
            <Sparkles className="h-[18px] w-[18px]" strokeWidth={2.2} />
            Soma Adhkar
          </Link>
        </div>
      </div>
    </section>
  )
}
