import { notFound } from "next/navigation"
import { LastReadWriter } from "@/components/quran/last-read-writer"
import { ReaderBody } from "@/components/quran/reader-body"
import { createClient } from "@/lib/supabase/server"
import { mapQuranVerse, mapSurah } from "@/lib/mappers"
import { fetchChapterVerses } from "@/lib/quran/api"
import type { ReaderVerse } from "@/lib/quran/types"
import { ArrowLeft, BookOpen, MapPin } from "lucide-react"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"

interface QuranSurahPageProps {
  params: Promise<{ id: string }>
}

/** Supabase fallback — keeps the 7 seeded surahs readable if the API is down. */
function dbVerseToReaderVerse(v: ReturnType<typeof mapQuranVerse>): ReaderVerse {
  return {
    id: `${v.surahNumber}:${v.verseNumber}`,
    surahNumber: v.surahNumber,
    verseNumber: v.verseNumber,
    arabicText: v.arabicText,
    translation: v.swahiliTranslation,
    tafsir: v.tafsir,
  }
}

export default async function QuranSurahPage({ params }: QuranSurahPageProps) {
  const { id } = await params
  const surahId = Number.parseInt(id)
  const supabase = await createClient()

  const { data: surahRow } = await supabase.from("surahs").select("*").eq("id", surahId).maybeSingle()
  if (!surahRow) {
    notFound()
  }
  const surah = mapSurah(surahRow)

  // Primary source: cached Quran.com API layer (Arabic + selected Swahili
  // translation + reciter audio). Falls back to Supabase rows on failure.
  let verses: ReaderVerse[] = []
  try {
    verses = await fetchChapterVerses({ chapter: surahId })
  } catch {
    const { data: verseRows } = await supabase
      .from("quran_verses")
      .select("*")
      .eq("surah_number", surahId)
      .order("verse_number", { ascending: true })
    verses = (verseRows ?? []).map(mapQuranVerse).map(dbVerseToReaderVerse)
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-6 max-lg:pt-0 max-lg:pb-10">
      <LastReadWriter surahId={surah.id} surahName={surah.name} verseCount={surah.numberOfVerses} />

      {/* Mobile surah header follows the shared dark patterned page-header pattern. */}
      <header className="star-pattern -mx-4 bg-[#052E27] px-4 pb-[74px] pt-3 text-white lg:hidden">
        <Link href="/quran" className="tap inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-[#A9C9BF]">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Qur&apos;ani
        </Link>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#C8A04A]">Sura ya {surah.id}</p>
        <h1 className="font-fraunces mt-1 text-[30px] font-bold leading-[1.15]">{surah.name}</h1>
        <p dir="rtl" className="arabic-text mt-1 text-[26px] leading-[1.6] text-[#F3E7C6]">{surah.arabicName}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#C8A04A]/35 bg-white/[0.08] px-3 text-[11.5px] font-semibold text-[#F3E7C6]">
            <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
            {surah.numberOfVerses} Aya
          </span>
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.08] px-3 text-[11.5px] font-semibold text-[#C9DDD6]">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
            {surah.revelationType}
          </span>
        </div>
      </header>

      {/* Desktop keeps the existing header and reading layout. */}
      <div className="hidden lg:block">
        <Link href="/quran">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Rudi kwenye Sura
          </Button>
        </Link>
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <CardTitle className="text-3xl mb-2">{surah.name}</CardTitle>
                <CardDescription className="arabic-text text-3xl mb-4">{surah.arabicName}</CardDescription>
                <div className="flex items-center gap-3 flex-wrap">
                  <Badge variant="secondary">{surah.numberOfVerses} Aya</Badge>
                  <Badge variant="outline">{surah.revelationType}</Badge>
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* key forces a fresh client state when navigating between surahs. */}
      <ReaderBody key={surah.id} surahId={surah.id} initialVerses={verses} />
    </div>
  )
}
