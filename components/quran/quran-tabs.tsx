"use client"

import { SurahList } from "@/components/quran/surah-list"
import { JuzList } from "@/components/quran/juz-list"
import { MushafTab } from "@/components/quran/mushaf-tab"
import { ResumeCard } from "@/components/quran/resume-card"
import { MobileSearchField } from "@/components/ui/mobile-search-field"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLastRead } from "@/hooks/use-last-read"
import type { Surah } from "@/lib/types"
import { useMemo, useState } from "react"

interface QuranTabsProps {
  surahs: Surah[]
  /** Mobile dark-band header copy (mockup ".ph"). */
  title: string
  description: string
}

export function QuranTabs({ surahs, title, description }: QuranTabsProps) {
  const [sortOrder, setSortOrder] = useState<"ascending" | "descending">("ascending")
  const [activeTab, setActiveTab] = useState("surah")
  const [query, setQuery] = useState("")
  const lastRead = useLastRead()

  // Mobile search filters the surah list live (name, Arabic name or number).
  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return surahs
    return surahs.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.arabicName.includes(q) ||
        String(s.id) === q,
    )
  }, [surahs, query])

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      {/* Mockup ".ph" dark band: title, description and (on the sura tab) the search field.
          When a resume card exists it overlaps this band (pb 74px + -mt 56px). */}
      <div className={`star-pattern -mx-4 bg-[#052E27] px-4 ${lastRead ? "pb-[74px]" : "pb-5"} pt-3 text-white lg:hidden`}>
        <h1 className="font-fraunces text-[30px] font-bold leading-[1.15]">{title}</h1>
        <p className="mt-1 text-[13.5px] text-[#C9DDD6]">{description}</p>
        {activeTab === "surah" && (
          <MobileSearchField
            value={query}
            onValueChange={setQuery}
            placeholder="Tafuta sura au aya"
            label="Tafuta sura au aya"
            variant="night"
            className="mt-3"
          />
        )}
      </div>

      {/* Mockup ".rc" card overlapping the header */}
      {lastRead && <ResumeCard last={lastRead} />}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 max-lg:mb-5 max-lg:gap-3">
        <TabsList className="h-11 w-full sm:w-auto grid grid-cols-3 sm:inline-flex max-lg:grid max-lg:h-11 max-lg:w-full max-lg:grid-cols-3 max-lg:rounded-[14px] max-lg:bg-[var(--m-greygreen)] max-lg:p-1">
          <TabsTrigger
            value="surah"
            className="text-sm font-medium px-6 max-lg:rounded-[11px] max-lg:px-0 max-lg:text-[13px] max-lg:font-bold max-lg:data-[state=active]:bg-white max-lg:data-[state=active]:text-[var(--m-pill-ink)] max-lg:data-[state=active]:shadow-[0_2px_6px_rgba(5,46,39,0.1)]"
          >
            Sura
          </TabsTrigger>
          <TabsTrigger
            value="juz"
            className="text-sm font-medium px-6 max-lg:rounded-[11px] max-lg:px-0 max-lg:text-[13px] max-lg:font-bold max-lg:data-[state=active]:bg-white max-lg:data-[state=active]:text-[var(--m-pill-ink)] max-lg:data-[state=active]:shadow-[0_2px_6px_rgba(5,46,39,0.1)]"
          >
            Juzu
          </TabsTrigger>
          <TabsTrigger
            value="mushaf"
            className="text-sm font-medium px-6 max-lg:rounded-[11px] max-lg:px-0 max-lg:text-[13px] max-lg:font-bold max-lg:data-[state=active]:bg-white max-lg:data-[state=active]:text-[var(--m-pill-ink)] max-lg:data-[state=active]:shadow-[0_2px_6px_rgba(5,46,39,0.1)]"
          >
            Mus&apos;haf
          </TabsTrigger>
        </TabsList>

        {/* Sorting only applies to the sura/juzu lists (mockup hides it on Mus'haf). */}
        {activeTab !== "mushaf" && (
          <Select value={sortOrder} onValueChange={(value: "ascending" | "descending") => setSortOrder(value)}>
            <SelectTrigger className="w-full sm:w-[200px] h-11 max-lg:h-11 max-lg:rounded-[14px] max-lg:border-[var(--m-line)] max-lg:bg-[var(--m-surface)] max-lg:text-[12px]">
              <span className="text-xs text-muted-foreground mr-1">PANGA:</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ascending">KUPANDA</SelectItem>
              <SelectItem value="descending">KUSHUKA</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      <TabsContent value="surah" className="mt-0">
        <SurahList surahs={filteredSurahs} sortOrder={sortOrder} />
      </TabsContent>

      <TabsContent value="juz" className="mt-0">
        <JuzList surahs={surahs} sortOrder={sortOrder} />
      </TabsContent>

      <TabsContent value="mushaf" className="mt-0">
        <MushafTab />
      </TabsContent>
    </Tabs>
  )
}
