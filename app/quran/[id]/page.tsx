import { notFound } from "next/navigation"
import { LastReadWriter } from "@/components/quran/last-read-writer"
import { ReaderBody } from "@/components/quran/reader-body"
import { createClient } from "@/lib/supabase/server"
import { mapQuranVerse, mapSurah } from "@/lib/mappers"
import { fetchChapterVerses } from "@/lib/quran/api"
import type { ReaderVerse } from "@/lib/quran/types"
import { ArrowLeft } from "lucide-react"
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

      {/* Mobile header (back · title · Arabic name · view seg) lives in
          ReaderBody's ReaderHero (mockup 11); desktop keeps this layout. */}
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
      <ReaderBody key={surah.id} surahId={surah.id} surah={surah} initialVerses={verses} />
    </div>
  )
}
