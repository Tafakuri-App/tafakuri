"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Card, CardDescription, CardHeader } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { useReaderSettings } from "@/hooks/use-reader-settings"
import { ayahPlayer } from "@/lib/quran/ayah-player"
import { DEFAULT_RECITER_ID, DEFAULT_TRANSLATION_ID, reciterById, translationById } from "@/lib/quran/catalog"
import { juzNumberFor } from "@/lib/quran-juz"
import type { ReaderVerse } from "@/lib/quran/types"
import type { Surah } from "@/lib/types"
import { BismillahCard } from "@/components/quran/bismillah-card"
import { MiniPlayer } from "@/components/quran/mini-player"
import { MushafView } from "@/components/quran/mushaf-view"
import { QariCard } from "@/components/quran/qari-card"
import { QariSheet } from "@/components/quran/qari-sheet"
import { ReaderHero } from "@/components/quran/reader-hero"
import { ReaderSettingsBar } from "@/components/quran/reader-settings-bar"
import { ReaderTopbar } from "@/components/quran/reader-topbar"
import { VerseCard } from "@/components/quran/verse-card"

const FALLBACK_RECITER = { id: 0, name: "Msomaji", short: "Msomaji", initials: "M" } as const

interface ReaderBodyProps {
  surahId: number
  /** Supabase surah row — hero/topbar titles and the Arabic name. */
  surah: Surah
  /** SSR verses rendered with the default translation + reciter. */
  initialVerses: ReaderVerse[]
}

/**
 * Client half of the surah reader. SSR serves the defaults (Swahili 49 +
 * default reciter); switching translation/reciter fetches one normalized
 * payload from /api/quran/verses (service-worker cached for offline).
 *
 * Owns the ayah player wiring, the repeat / auto-advance ended-chain, the
 * speed control, prev/next transport, the qari settings sheet and the
 * card/mushaf view switch (mockups 11-13).
 */
export function ReaderBody({ surahId, surah, initialVerses }: ReaderBodyProps) {
  const { settings, update } = useReaderSettings()
  const [verses, setVerses] = useState<ReaderVerse[]>(initialVerses)
  const [loading, setLoading] = useState(false)
  const [playback, setPlayback] = useState(() => ayahPlayer.getSnapshot())
  const [sheetOpen, setSheetOpen] = useState(false)
  const [scrolledPage, setScrolledPage] = useState<number | null>(initialVerses[0]?.page ?? null)
  const { toast } = useToast()

  const initialRef = useRef(initialVerses)
  const defaultsSelected =
    settings.translationId === DEFAULT_TRANSLATION_ID && settings.reciterId === DEFAULT_RECITER_ID

  // Track ayah playback (active highlight, play/pause icons).
  useEffect(() => ayahPlayer.subscribe(() => setPlayback(ayahPlayer.getSnapshot())), [])

  // Never leave recitation playing when the reader unmounts.
  useEffect(() => () => ayahPlayer.stopIfOwner(), [])

  // Swap verse data when the user picks a non-default translation/reciter.
  useEffect(() => {
    if (defaultsSelected) {
      setVerses(initialRef.current)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    const params = new URLSearchParams({
      chapter: String(surahId),
      translation: String(settings.translationId),
      audio: String(settings.reciterId),
    })
    fetch(`/api/quran/verses?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<{ verses?: ReaderVerse[] }>
      })
      .then((json) => {
        if (!cancelled && Array.isArray(json.verses) && json.verses.length > 0) {
          setVerses(json.verses)
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast({
            title: "Maudhui hayakupatikana",
            description: "Tafsiri hii haijawepo mtandaoni. Jaribu tena baadaye.",
            variant: "destructive",
          })
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [surahId, settings.translationId, settings.reciterId, defaultsSelected, toast])

  // Playback speed applies immediately (also stored for future sessions).
  useEffect(() => {
    ayahPlayer.setSpeed(settings.speed)
  }, [settings.speed])

  const reciter = reciterById(settings.reciterId)
  const reciterName = reciter?.name ?? ""
  const translationAuthor = translationById(settings.translationId)?.author ?? ""

  const togglePlay = (verse: ReaderVerse) => {
    if (!verse.audioUrl) return
    void ayahPlayer.play(verse.id, verse.audioUrl)
  }

  // Verse shown in the mini-player / playback row: the loaded one, else the first.
  const currentVerse = useMemo(
    () => verses.find((v) => v.id === playback.verseKey) ?? verses[0] ?? null,
    [verses, playback.verseKey],
  )

  const playSurah = () => {
    const first = verses.find((v) => v.audioUrl)
    if (first?.audioUrl) void ayahPlayer.play(first.id, first.audioUrl)
  }

  /** Nearest ayah with audio in the given direction (−1 previous, +1 next). */
  const stepVerse = (delta: number) => {
    const index = currentVerse ? verses.findIndex((v) => v.id === currentVerse.id) : -1
    const order =
      delta > 0
        ? verses.slice(index + 1)
        : verses.slice(0, index < 0 ? verses.length : index).reverse()
    const target = order.find((v) => v.audioUrl)
    if (target?.audioUrl) void ayahPlayer.play(target.id, target.audioUrl)
  }

  // Repeat counter: additional plays of the current ayah left before the
  // ended-chain may advance (repeat 1 = play once, 0 = unlimited).
  const repeatLeft = useRef(0)
  useEffect(() => {
    repeatLeft.current = settings.repeat > 0 ? settings.repeat - 1 : 0
  }, [playback.verseKey, settings.repeat])

  // Ended-chain: repeat the ayah N times, then auto-advance when enabled.
  useEffect(() => {
    return ayahPlayer.onEnded((key) => {
      const index = verses.findIndex((v) => v.id === key)
      if (index < 0) return
      const current = verses[index]
      if (settings.repeat === 0) {
        // Bila kikomo — replay forever (auto-advance never kicks in).
        if (current.audioUrl) void ayahPlayer.play(current.id, current.audioUrl)
        return
      }
      if (repeatLeft.current > 0) {
        repeatLeft.current -= 1
        if (current.audioUrl) void ayahPlayer.play(current.id, current.audioUrl)
        return
      }
      if (!settings.autoNext) return
      const next = verses.slice(index + 1).find((v) => v.audioUrl)
      if (next?.audioUrl) void ayahPlayer.play(next.id, next.audioUrl)
    })
  }, [verses, settings.repeat, settings.autoNext])

  // Topbar position: the panel crossing the viewport wins, else the loaded ayah.
  const pageAnchor = useMemo(() => {
    if (scrolledPage !== null) {
      const byPage = verses.find((v) => v.page === scrolledPage)
      if (byPage) return byPage
    }
    return currentVerse ?? verses[0] ?? null
  }, [scrolledPage, verses, currentVerse])

  const page = scrolledPage ?? pageAnchor?.page ?? null
  const juz = pageAnchor
    ? (pageAnchor.juz ?? juzNumberFor(pageAnchor.surahNumber, pageAnchor.verseNumber))
    : 1

  return (
    <>
      {/* Mobile hero (card view) or mushaf topbar — desktop keeps the
          existing page header + controls. */}
      {settings.view === "mushaf" ? (
        <ReaderTopbar
          surah={surah}
          page={page}
          juz={juz}
          reciter={reciter ?? FALLBACK_RECITER}
          onOpenSheet={() => setSheetOpen(true)}
        />
      ) : (
        <ReaderHero
          surah={surah}
          view={settings.view}
          onViewChange={(view) => update({ view })}
        />
      )}

      {/* Desktop controls (mockups are mobile-first; the sheet covers mobile). */}
      <div className="hidden lg:block">
        <ReaderSettingsBar settings={settings} onChange={update} loading={loading} />
      </div>

      {/* Mobile msomaji card (mockup ".qb") — card view only. */}
      {settings.view === "card" && reciter && (
        <div className="max-lg:-mt-1.5 max-lg:mb-4">
          <QariCard
            reciter={reciter}
            onOpen={() => setSheetOpen(true)}
            onPlaySurah={playSurah}
            className="lg:hidden"
          />
        </div>
      )}

      <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
        {settings.view === "mushaf" ? (
          <MushafView
            surahId={surahId}
            verses={verses}
            playingKey={playback.verseKey}
            isPlaying={playback.playing}
            currentVerse={currentVerse}
            translationAuthor={translationAuthor}
            reciterName={reciterName}
            surahArabicName={surah.arabicName}
            onTogglePlay={togglePlay}
            onPrev={() => stepVerse(-1)}
            onNext={() => stepVerse(1)}
            onPageChange={setScrolledPage}
          />
        ) : (
          <div className="relative space-y-3 pb-[170px] lg:space-y-4 lg:pb-[110px]">
            {surahId !== 1 && surahId !== 9 && <BismillahCard />}
            {verses.length > 0 ? (
              verses.map((verse) => (
                <VerseCard
                  key={verse.id}
                  verse={verse}
                  isPlaying={playback.verseKey === verse.id && playback.playing}
                  onTogglePlay={verse.audioUrl ? () => togglePlay(verse) : undefined}
                />
              ))
            ) : (
              <Card className="max-lg:rounded-[20px] max-lg:border-[var(--m-line)] max-lg:shadow-[0_10px_24px_rgba(5,46,39,0.10)]">
                <CardHeader>
                  <CardDescription>Aya za sura hii hazijawekwa bado. Tafadhali rudi baadaye.</CardDescription>
                </CardHeader>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Fixed mini-player (mockup ".mp") — card view, hidden behind the sheet. */}
      {settings.view === "card" && currentVerse && !sheetOpen && (
        <MiniPlayer
          surahName={surah.name}
          verseNumber={currentVerse.verseNumber}
          verseCount={surah.numberOfVerses}
          reciter={reciter ?? FALLBACK_RECITER}
          speed={settings.speed}
          isPlaying={playback.playing}
          onToggle={() => currentVerse && togglePlay(currentVerse)}
          onPrev={() => stepVerse(-1)}
          onNext={() => stepVerse(1)}
        />
      )}

      {/* Single settings hub (mockup 13). */}
      <QariSheet open={sheetOpen} onOpenChange={setSheetOpen} settings={settings} onChange={update} />
    </>
  )
}
