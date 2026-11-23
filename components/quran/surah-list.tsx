"use client"

import { Card } from "@/components/ui/card"
import type { Surah } from "@/lib/types"
import Link from "next/link"
import { useMemo, useState } from "react"

interface SurahListProps {
  surahs: Surah[]
  sortOrder?: "ascending" | "descending"
}

export function SurahList({ surahs, sortOrder = "ascending" }: SurahListProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const sortedSurahs = useMemo(() => {
    const sorted = [...surahs]
    return sortOrder === "ascending"
      ? sorted.sort((a, b) => a.id - b.id)
      : sorted.sort((a, b) => b.id - a.id)
  }, [surahs, sortOrder])

  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 max-lg:grid-cols-1 max-lg:gap-3">
      {sortedSurahs.map((surah) => {
        const isActive = selectedId === surah.id
        return (
          <Link
            key={surah.id}
            href={`/quran/${surah.id}`}
            onClick={() => setSelectedId(surah.id)}
          >
            <Card
              className={`transition-all hover:shadow-md cursor-pointer border p-4 max-lg:rounded-[18px] max-lg:border-[var(--m-line)] max-lg:p-4 max-lg:shadow-none ${
                isActive
                  ? "bg-primary/5 border-primary text-primary"
                  : "hover:border-primary/30"
              }`}
            >
              <div className="flex items-center gap-4 max-lg:gap-3.5">
                {/* Gold diamond number marker on mobile, matching the Juz card. */}
                <div className="flex-shrink-0 w-11 h-11 flex items-center justify-center">
                  <div
                    className={`w-9 h-9 rotate-45 rounded-sm flex items-center justify-center max-lg:h-10 max-lg:w-10 max-lg:rounded-[6px] max-lg:border max-lg:border-[#C8A04A]/60 max-lg:bg-[var(--m-sand)] ${
                      isActive ? "bg-primary max-lg:bg-[#D8B25C]" : "bg-muted"
                    }`}
                  >
                    <span
                      className={`text-sm font-bold -rotate-45 max-lg:text-[13px] ${
                        isActive ? "text-primary-foreground max-lg:text-[#052E27]" : "text-foreground max-lg:text-[var(--m-amber)]"
                      }`}
                    >
                      {surah.id}
                    </span>
                  </div>
                </div>

                {/* Surah name + revelation type */}
                <div className="flex-1 min-w-0">
                  <h3
                    className={`font-bold text-base mb-0.5 truncate max-lg:text-[14.5px] max-lg:leading-tight ${
                      isActive ? "text-primary" : ""
                    }`}
                  >
                    {surah.name}
                  </h3>
                  <p
                    className={`text-sm truncate max-lg:text-[11.5px] ${
                      isActive ? "text-primary/80" : "text-muted-foreground"
                    }`}
                  >
                    {surah.revelationType === "Makki" ? "Makka" : "Madina"}
                  </p>
                </div>

                {/* Arabic name + verse count */}
                <div className="flex-shrink-0 text-right">
                  <p className="arabic-text text-xl mb-0.5 leading-none max-lg:text-2xl max-lg:text-[var(--m-ink)]">{surah.arabicName}</p>
                  <p
                    className={`text-xs ${
                      isActive ? "text-primary/80" : "text-muted-foreground"
                    }`}
                  >
                    {surah.numberOfVerses} Aya
                  </p>
                </div>
              </div>
            </Card>
          </Link>
        )
      })}
    </div>
  )
}
