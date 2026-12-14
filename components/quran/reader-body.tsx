"use client"

import { useEffect, useRef, useState } from "react"
import { Card, CardDescription, CardHeader } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { useReaderSettings } from "@/hooks/use-reader-settings"
import { ayahPlayer } from "@/lib/quran/ayah-player"
import { DEFAULT_RECITER_ID, DEFAULT_TRANSLATION_ID, reciterById, translationById } from "@/lib/quran/catalog"
import type { ReaderVerse } from "@/lib/quran/types"
import { BismillahCard } from "@/components/quran/bismillah-card"
import { MushafView } from "@/components/quran/mushaf-view"
import { ReaderSettingsBar } from "@/components/quran/reader-settings-bar"
import { VerseCard } from "@/components/quran/verse-card"

interface ReaderBodyProps {
  surahId: number
  /** SSR verses rendered with the default translation + reciter. */
  initialVerses: ReaderVerse[]
}

/**
 * Client half of the surah reader. SSR serves the defaults (Swahili 49 +
 * default reciter); switching translation/reciter fetches one normalized
 * payload from /api/quran/verses (service-worker cached for offline).
 * Owns the ayah player wiring, auto-advance and the card/mushaf view switch.
 */
export function ReaderBody({ surahId, initialVerses }: ReaderBodyProps) {
  const { settings, update } = useReaderSettings()
  const [verses, setVerses] = useState<ReaderVerse[]>(initialVerses)
  const [loading, setLoading] = useState(false)
  const [playback, setPlayback] = useState(() => ayahPlayer.getSnapshot())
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

  const togglePlay = (verse: ReaderVerse) => {
    if (!verse.audioUrl) return
    void ayahPlayer.play(verse.id, verse.audioUrl)
  }

  // Auto-advance: when an ayah ends, play the next one that has audio.
  useEffect(() => {
    return ayahPlayer.onEnded((key) => {
      const index = verses.findIndex((v) => v.id === key)
      if (index < 0) return
      const next = verses.slice(index + 1).find((v) => v.audioUrl)
      if (next?.audioUrl) void ayahPlayer.play(next.id, next.audioUrl)
    })
  }, [verses])

  const reciterName = reciterById(settings.reciterId)?.name ?? ""
  const translationAuthor = translationById(settings.translationId)?.author ?? ""

  return (
    <>
      {/* Controls overlap the dark header on mobile (matches the -56px mockup rule). */}
      <div className="max-lg:-mt-[56px]">
        <ReaderSettingsBar settings={settings} onChange={update} loading={loading} />
      </div>

      <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
        {settings.view === "mushaf" ? (
          <MushafView
            surahId={surahId}
            verses={verses}
            playingKey={playback.verseKey}
            isPlaying={playback.playing}
            translationAuthor={translationAuthor}
            reciterName={reciterName}
            onTogglePlay={togglePlay}
          />
        ) : (
          <div className="relative space-y-3 lg:space-y-4">
            {surahId !== 1 && surahId !== 9 && <BismillahCard />}
            {verses.length > 0 ? (
              verses.map((verse) => (
                <VerseCard
                  key={verse.id}
                  verse={verse}
                  reciterName={reciterName}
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
    </>
  )
}
