"use client"

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { Card, CardDescription, CardHeader } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { useReaderSettings } from "@/hooks/use-reader-settings"
import { useAyahChain, useAyahTransport } from "@/hooks/use-ayah-chain"
import { ayahPlayer } from "@/lib/quran/ayah-player"
import { DEFAULT_RECITER_ID, DEFAULT_TRANSLATION_ID, reciterById, translationById } from "@/lib/quran/catalog"
import { juzNumberFor } from "@/lib/quran-juz"
import type { ReaderVerse } from "@/lib/quran/types"
import type { Surah } from "@/lib/types"
import { BismillahCard } from "@/components/quran/bismillah-card"
import { MushafFocus } from "@/components/quran/mushaf-focus"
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

  // "Kaa macho" — hold a screen wake lock while reading (opt-in setting).
  useEffect(() => {
    if (!settings.keepAwake) return
    let cancelled = false
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> }
    }
    nav.wakeLock
      ?.request("screen")
      .then((handle) => {
        if (cancelled) void handle.release()
        else lock = handle
      })
      .catch(() => {
        // Unsupported or denied — reading continues normally.
      })
    return () => {
      cancelled = true
      void lock?.release()
    }
  }, [settings.keepAwake])

  const reciter = reciterById(settings.reciterId)
  const reciterName = reciter?.name ?? ""
  const translationAuthor = translationById(settings.translationId)?.author ?? ""

  // Verse shown in the playback row: the loaded one, else the first.
  const currentVerse = useMemo(
    () => verses.find((v) => v.id === playback.verseKey) ?? verses[0] ?? null,
    [verses, playback.verseKey],
  )

  // Transport + repeat / auto-advance chain (shared with the Sauti player).
  const { togglePlay, step: stepVerse, playSurah } = useAyahTransport({ verses, currentVerse })
  useAyahChain({
    verses,
    verseKey: playback.verseKey,
    repeat: settings.repeat,
    autoNext: settings.autoNext,
  })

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

  // Mus'haf and full-screen focus share the topbar; focus floats over it.
  const isMushafLike = settings.view === "mushaf" || settings.view === "focus"

  // Typography from the settings sheet (mockup 16 sliders).
  const typeVars = {
    "--arabic-size": `${settings.arabicFontSize}px`,
    "--trans-size": `${settings.translationFontSize}px`,
  } as CSSProperties

  return (
    <>
      {/* Mobile hero (card view) or mushaf topbar — desktop keeps the
          existing page header + controls. */}
      {isMushafLike ? (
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

      <div
        className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}
        style={typeVars}
      >
        {isMushafLike ? (
          <MushafView
            surahId={surahId}
            verses={verses}
            playingKey={playback.verseKey}
            isPlaying={playback.playing}
            currentVerse={currentVerse}
            translationAuthor={translationAuthor}
            reciterName={reciterName}
            surahArabicName={surah.arabicName}
            pageColor={settings.pageColor}
            onTogglePlay={togglePlay}
            onPrev={() => stepVerse(-1)}
            onNext={() => stepVerse(1)}
            onPageChange={setScrolledPage}
          />
        ) : (
          <div className="relative space-y-3 pb-28 lg:space-y-4 lg:pb-10">
            {surahId !== 1 && surahId !== 9 && <BismillahCard />}
            {verses.length > 0 ? (
              verses.map((verse) => (
                <VerseCard
                  key={verse.id}
                  verse={verse}
                  isPlaying={playback.verseKey === verse.id && playback.playing}
                  onTogglePlay={verse.audioUrl ? () => togglePlay(verse) : undefined}
                  showTranslation={settings.showTranslation}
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

      {/* Full-screen focus mode (mockups 14/15) — floats above everything
          except the settings sheet (z-[70]). */}
      {settings.view === "focus" && (
        <MushafFocus
          surah={surah}
          verses={verses}
          playingKey={playback.verseKey}
          isPlaying={playback.playing}
          currentVerse={currentVerse}
          reciter={reciter ?? FALLBACK_RECITER}
          pageColor={settings.pageColor}
          page={page}
          juz={juz}
          onTogglePlay={togglePlay}
          onPrev={() => stepVerse(-1)}
          onNext={() => stepVerse(1)}
          onPageChange={setScrolledPage}
          onOpenSheet={() => setSheetOpen(true)}
          onClose={() => update({ view: "mushaf" })}
        />
      )}

      {/* Single settings hub (mockup 13 → 16). */}
      <QariSheet open={sheetOpen} onOpenChange={setSheetOpen} settings={settings} onChange={update} />
    </>
  )
}
