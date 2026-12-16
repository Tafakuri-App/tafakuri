"use client"

import { useState } from "react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Copy,
  Pause,
  Play,
  Share2,
} from "lucide-react"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { shareContent, copyToClipboard } from "@/lib/utils/share"
import type { ReaderVerse } from "@/lib/quran/types"

interface VerseCardProps {
  verse: ReaderVerse
  /** Whether this ayah's recitation is currently playing. */
  isPlaying?: boolean
  /** Play/pause handler — omitted where audio is unavailable (e.g. juz view). */
  onTogglePlay?: () => void
  /** Hide the paper translation box (settings sheet "Onyesha tafsiri"). */
  showTranslation?: boolean
}

/**
 * ".vc" ayah card (mockup 11): number badge + bookmark, centered Arabic,
 * paper translation box, Sikiliza / Nakili / Shiriki action row, and a gold
 * ring while the ayah is being recited. Keeps tafsir and the #aya-N anchor
 * (scroll target for resume / page jumps).
 */
export function VerseCard({
  verse,
  isPlaying = false,
  onTogglePlay,
  showTranslation = true,
}: VerseCardProps) {
  const [showTafsir, setShowTafsir] = useState(false)
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { toast } = useToast()

  const bookmarked = isBookmarked("quran_verse", verse.id)
  const canPlay = !!verse.audioUrl && !!onTogglePlay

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

  const plainText = `${verse.arabicText}\n\n${verse.translation}\n\nAya ${verse.verseNumber}`

  const handleShare = async () => {
    const shared = await shareContent("Aya ya Qurani", plainText)
    if (!shared) {
      toast({
        title: "Kushiriki hakuwezekani",
        description: "Kifaa chako hakitumii kipengele cha kushiriki",
      })
    }
  }

  const handleCopy = async () => {
    const copied = await copyToClipboard(plainText)
    if (copied) {
      toast({ title: "Imenakiliwa", description: "Aya imenakiliwa kwenye clipboard" })
    } else {
      toast({
        title: "Kunakili kumeshindikana",
        description: "Tafadhali jaribu tena",
        variant: "destructive",
      })
    }
  }

  const pill =
    "flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--m-line)] bg-[var(--m-surface)] px-2 text-[13px] font-semibold text-[var(--m-ink)] outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-primary"

  return (
    <article
      id={`aya-${verse.verseNumber}`}
      data-page={verse.page}
      className={`scroll-mt-24 rounded-[24px] border bg-[var(--m-surface)] p-4 transition-shadow ${
        isPlaying
          ? "border-2 border-[#C8A04A] shadow-[0_0_0_5px_rgba(200,160,74,0.18),0_10px_24px_rgba(5,46,39,0.10)]"
          : "border-[var(--m-line)] shadow-[0_6px_18px_rgba(5,46,39,0.06)]"
      }`}
    >
      {/* Header: ayah number badge + bookmark */}
      <div className="flex items-center justify-between">
        <span
          className={`grid h-[38px] w-[38px] place-items-center rounded-full text-[15px] font-bold ${
            isPlaying ? "bg-[#C8A04A] text-[#052E27]" : "bg-[#F7ECCF] text-[#9A7516]"
          }`}
        >
          {verse.verseNumber}
        </span>
        <button
          type="button"
          onClick={handleBookmark}
          className="grid h-11 w-11 place-items-center rounded-full outline-none transition-transform duration-150 touch-manipulation active:scale-90 focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={bookmarked ? "Ondoa alama" : "Weka alama"}
        >
          {bookmarked ? (
            <BookmarkCheck className="h-5 w-5 text-primary" />
          ) : (
            <Bookmark className="h-5 w-5 text-primary" />
          )}
        </button>
      </div>

      {/* Arabic — centered, generous line height (mockup ".ar").
          Size comes from the settings-sheet slider via --arabic-size. */}
      <p
        dir="rtl"
        className="arabic-text mt-2 text-center leading-[2] text-[var(--m-ink)] max-lg:leading-[1.95]"
        style={{ fontSize: "var(--arabic-size, 28px)" }}
      >
        {verse.arabicText}
      </p>

      {/* Translation on paper (mockup ".tx") — fixed light paper so it reads
          as a page in both light and dark mode. */}
      {showTranslation && (
        <div
          className="mt-2 rounded-[18px] bg-[#F3F6F0] p-3.5 leading-[1.55] text-[#10261F]"
          style={{ fontSize: "var(--trans-size, 14px)" }}
        >
          {verse.translation}
        </div>
      )}

      {/* Action row: Sikiliza (green) · Nakili · Shiriki */}
      <div className="mt-3 flex gap-2 border-t border-dashed border-[var(--m-line)] pt-3">
        {canPlay && (
          <button
            type="button"
            onClick={onTogglePlay}
            className={`min-h-[42px] flex-1 rounded-full px-2 text-[13px] font-semibold outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-primary ${
              isPlaying
                ? "border border-[#C8A04A] bg-[#F7ECCF] text-[#7A5C16]"
                : "border border-primary bg-primary text-white"
            }`}
            aria-label={isPlaying ? `Simamisha aya ${verse.verseNumber}` : `Sikiliza aya ${verse.verseNumber}`}
          >
            <span className="flex items-center justify-center gap-1.5">
              {isPlaying ? (
                <Pause aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor" />
              ) : (
                <Play aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor" />
              )}
              {isPlaying ? "Simamisha" : "Sikiliza"}
            </span>
          </button>
        )}
        <button type="button" onClick={handleCopy} className={pill} aria-label="Nakili aya hii">
          <Copy aria-hidden="true" className="h-4 w-4" />
          Nakili
        </button>
        <button type="button" onClick={handleShare} className={pill} aria-label="Shiriki aya hii">
          <Share2 aria-hidden="true" className="h-4 w-4" />
          Shiriki
        </button>
      </div>

      {/* Tafsir (kept from the previous round) */}
      {verse.tafsir && (
        <Collapsible open={showTafsir} onOpenChange={setShowTafsir} className="mt-3">
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--m-line)] bg-[var(--m-surface)] text-[13px] font-semibold text-[var(--m-ink)] outline-none transition-transform duration-150 touch-manipulation active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary"
            >
              {showTafsir ? (
                <>
                  <ChevronUp aria-hidden="true" className="h-4 w-4" />
                  Ficha Tafsiri
                </>
              ) : (
                <>
                  <ChevronDown aria-hidden="true" className="h-4 w-4" />
                  Onyesha Tafsiri
                </>
              )}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3">
            <div className="rounded-xl border border-[var(--m-line)] bg-[var(--m-paper)] p-4">
              <p className="text-sm leading-relaxed text-[var(--m-ink-soft)]">{verse.tafsir}</p>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </article>
  )
}
