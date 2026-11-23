"use client"

import { useCallback, useState } from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowRight, Bookmark, BookmarkCheck, Copy, Share2, Sparkles } from "lucide-react"
import { CopyActionsSheet } from "@/components/ui/copy-actions-sheet"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { shareContent, copyToClipboard } from "@/lib/utils/share"
import { drawShareImage, downloadCanvasAsImage } from "@/lib/utils/share-image"
import type { QuranVerse } from "@/lib/types"

interface DailyVerseCardProps {
  verse: QuranVerse
  surahName?: string
}

export function DailyVerseCard({ verse, surahName }: DailyVerseCardProps) {
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { toast } = useToast()
  const [downloading, setDownloading] = useState(false)

  const bookmarked = isBookmarked("quran_verse", verse.id)
  const reference = `${surahName ?? `Surah ${verse.surahNumber}`} (${verse.surahNumber}:${verse.verseNumber})`

  const TAFSIR_LIMIT = 160
  const tafsirTrimmed =
    verse.tafsir && verse.tafsir.length > TAFSIR_LIMIT
      ? `${verse.tafsir.slice(0, TAFSIR_LIMIT).trimEnd()}...`
      : verse.tafsir

  const handleBookmark = async () => {
    const wasBookmarked = bookmarked
    const ok = await toggleBookmark("quran_verse", verse.id)
    if (!ok) return
    toast(
      wasBookmarked
        ? { title: "Alama imeondolewa", description: "Aya imeondolewa kwenye alama zako" }
        : { title: "Alama imewekwa", description: "Aya imehifadhiwa kwenye alama zako" },
    )
  }

  const handleShare = async () => {
    const text = `${reference}\n\n${verse.arabicText}\n\n${verse.swahiliTranslation}`
    const shared = await shareContent("Aya ya Leo", text)
    if (!shared) {
      toast({ title: "Kushiriki hakuwezekani", description: "Nakili maandishi badala yake" })
    }
  }

  const handleCopy = async () => {
    let text = `${reference}\n\n${verse.arabicText}\n\nTarjama:\n${verse.swahiliTranslation}`
    if (verse.tafsir) {
      text += `\n\nTafsiri:\n${verse.tafsir}`
    }
    const copied = await copyToClipboard(text)
    toast(
      copied
        ? { title: "Imenakiliwa", description: "Aya imenakiliwa kwenye clipboard" }
        : { title: "Kunakili kumeshindikana", description: "Tafadhali jaribu tena", variant: "destructive" },
    )
  }

  const handleDownload = useCallback(async () => {
    setDownloading(true)
    try {
      const canvas = drawShareImage({
        title: "Aya ya Leo",
        meta: reference,
        arabicText: verse.arabicText,
        arabicAlign: "right",
        translationLabel: "Tarjama",
        translation: verse.swahiliTranslation,
      })
      downloadCanvasAsImage(canvas, "aya")
      toast({ title: "Imepakuliwa", description: "Aya imepakuliwa kama picha" })
    } catch {
      toast({ title: "Imeshindikana kupakua", variant: "destructive" })
    } finally {
      setDownloading(false)
    }
  }, [verse, reference, toast])

  return (
    <section
      className="mihrab relative overflow-hidden text-center lg:rounded-3xl lg:border-0 lg:bg-gradient-to-br lg:from-primary lg:via-primary lg:to-primary/90 lg:text-left lg:shadow-lg lg:before:content-none"
      aria-label="Aya ya Leo"
    >
      {/* Soft glow ornaments (desktop only — the mobile arch is clean white) */}
      <div className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-primary-foreground/10 blur-3xl max-lg:hidden" />
      <div className="pointer-events-none absolute -bottom-16 -left-12 h-40 w-40 rounded-full bg-accent/30 blur-3xl max-lg:hidden" />

      {/* Mushaf-style inner frame (desktop); mobile uses the arch padding */}
      <div className="relative px-[22px] pb-[24px] pt-[36px] lg:m-2 lg:rounded-[1.15rem] lg:border lg:border-primary-foreground/20 lg:px-6 lg:pb-6 lg:pt-6 lg:text-left">
        <div className="flex items-center justify-between gap-2 max-lg:flex-col max-lg:items-center max-lg:justify-center">
          <div className="flex flex-col items-start max-lg:items-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/10 px-2.5 py-1 text-[11px] font-medium text-primary-foreground/90 max-lg:bg-transparent max-lg:px-0 max-lg:py-0 max-lg:text-[12.5px] max-lg:font-bold max-lg:text-primary lg:mb-2 lg:rounded-none lg:bg-transparent lg:px-0 lg:py-0 lg:text-2xl lg:font-bold lg:text-primary-foreground">
              <Sparkles className="h-3.5 w-3.5 text-accent max-lg:text-primary lg:h-5 lg:w-5" />
              Aya ya Leo
            </span>
            <span className="hidden text-sm text-primary-foreground/80 lg:block">
              {new Date().toLocaleDateString("sw-TZ", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          </div>
          <Badge
            variant="outline"
            className="border-primary-foreground/25 text-[11px] text-primary-foreground/90 max-lg:border-0 max-lg:bg-[var(--m-seamint)] max-lg:px-2.5 max-lg:font-bold max-lg:text-primary"
          >
            {reference}
          </Badge>
        </div>

        <p
          className="arabic-text mt-6 text-center leading-loose text-primary-foreground text-[1.65rem] max-lg:mb-2 max-lg:mt-5 max-lg:text-[31px] max-lg:leading-[1.9] max-lg:text-[var(--m-ink)]"
          dir="rtl"
        >
          {verse.arabicText}
        </p>

        {/* Gold divider (desktop ornament) */}
        <div className="mt-5 flex items-center gap-2.5 max-lg:hidden" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-accent/60" />
          <Sparkles className="h-3 w-3 text-accent" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-accent/60" />
        </div>

        <p className="mt-4 text-base leading-relaxed text-primary-foreground/95 sm:text-lg max-lg:mt-3.5 max-lg:text-sm max-lg:text-foreground">
          {verse.swahiliTranslation}
        </p>

        {verse.moral && (
          <div className="mt-4 rounded-lg border border-primary-foreground/15 bg-primary-foreground/5 p-3.5 max-lg:mt-3 max-lg:border-[var(--m-line)] max-lg:bg-[var(--m-chokaa)] max-lg:text-left">
            <p className="text-sm leading-relaxed text-primary-foreground/85 max-lg:text-foreground">
              <span className="font-semibold text-accent max-lg:text-primary">Fundisho: </span>
              {verse.moral}
            </p>
          </div>
        )}

        {tafsirTrimmed && (
          <div className="mt-3 rounded-lg border border-primary-foreground/15 bg-primary-foreground/5 p-3.5 max-lg:border-[var(--m-line)] max-lg:bg-[var(--m-chokaa)] max-lg:text-left">
            <p className="text-sm leading-relaxed text-primary-foreground/85 max-lg:text-foreground">
              <span className="font-semibold text-primary-foreground max-lg:text-foreground">Tafsiri: </span>
              {tafsirTrimmed}
            </p>
          </div>
        )}

        <Link
          href={`/quran/${verse.surahNumber}#aya-${verse.verseNumber}`}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-primary-foreground/20 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/40 max-lg:mt-3 max-lg:border-0 max-lg:bg-transparent max-lg:py-0 max-lg:text-[12.5px] max-lg:font-bold max-lg:text-primary hover:max-lg:bg-transparent"
        >
          Soma Zaidi kwenye Sura
          <ArrowRight className="h-4 w-4" />
        </Link>

        <div className="mt-3 grid grid-cols-3 gap-2 max-lg:mt-3.5 max-lg:border-t max-lg:border-dashed max-lg:border-[var(--m-line)] max-lg:pt-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleBookmark}
            className="border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground max-lg:rounded-full max-lg:border-0 max-lg:bg-[var(--m-chokaa)] max-lg:text-xs max-lg:font-semibold max-lg:text-primary hover:max-lg:bg-[var(--m-greygreen)] hover:max-lg:text-primary"
          >
            {bookmarked ? (
              <BookmarkCheck className="h-4 w-4 text-accent sm:mr-1.5" />
            ) : (
              <Bookmark className="h-4 w-4 sm:mr-1.5" />
            )}
            <span className="hidden sm:inline max-lg:inline">{bookmarked ? "Imehifadhiwa" : "Hifadhi"}</span>
          </Button>
          <CopyActionsSheet
            trigger={
              <Button
                variant="outline"
                size="sm"
                disabled={downloading}
                className="border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground max-lg:rounded-full max-lg:border-0 max-lg:bg-[var(--m-chokaa)] max-lg:text-xs max-lg:font-semibold max-lg:text-primary hover:max-lg:bg-[var(--m-greygreen)] hover:max-lg:text-primary"
              >
                <Copy className="h-4 w-4 sm:mr-1.5" />
                <span className="hidden sm:inline max-lg:inline">Nakili</span>
              </Button>
            }
            description="Chagua unavyotaka kuhifadhi au kushiriki aya hii."
            onCopy={handleCopy}
            onDownload={handleDownload}
            downloading={downloading}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground max-lg:rounded-full max-lg:border-0 max-lg:bg-[var(--m-chokaa)] max-lg:text-xs max-lg:font-semibold max-lg:text-primary hover:max-lg:bg-[var(--m-greygreen)] hover:max-lg:text-primary"
          >
            <Share2 className="h-4 w-4 sm:mr-1.5" />
            <span className="hidden sm:inline max-lg:inline">Shiriki</span>
          </Button>
        </div>
      </div>
    </section>
  )
}
