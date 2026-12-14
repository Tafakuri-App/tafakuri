"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Bookmark, BookmarkCheck, ChevronDown, ChevronUp, Share2, Copy, Pause, Play } from "lucide-react"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { shareContent, copyToClipboard } from "@/lib/utils/share"
import type { ReaderVerse } from "@/lib/quran/types"

interface VerseCardProps {
  verse: ReaderVerse
  /** Reciter ("msomaji") whose recitation plays for this ayah. */
  reciterName?: string
  /** Whether this ayah's recitation is currently playing. */
  isPlaying?: boolean
  /** Play/pause handler — omitted where audio is unavailable (e.g. juz view). */
  onTogglePlay?: () => void
}

export function VerseCard({ verse, reciterName, isPlaying = false, onTogglePlay }: VerseCardProps) {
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

  const handleShare = async () => {
    const text = `${verse.arabicText}\n\n${verse.translation}\n\nAya ${verse.verseNumber}`
    const shared = await shareContent("Aya ya Qurani", text)
    if (!shared) {
      toast({
        title: "Kushiriki hakuwezekani",
        description: "Kifaa chako hakitumii kipengele cha kushiriki",
      })
    }
  }

  const handleCopy = async () => {
    const text = `${verse.arabicText}\n\n${verse.translation}\n\nAya ${verse.verseNumber}`
    const copied = await copyToClipboard(text)
    if (copied) {
      toast({
        title: "Imenakiliwa",
        description: "Aya imenakiliwa kwenye clipboard",
      })
    } else {
      toast({
        title: "Kunakili kumeshindikana",
        description: "Tafadhali jaribu tena",
        variant: "destructive",
      })
    }
  }

  return (
    <Card
      id={`aya-${verse.verseNumber}`}
      className={`scroll-mt-24 overflow-hidden transition-shadow max-lg:rounded-[18px] max-lg:border-[var(--m-line)] max-lg:shadow-[0_5px_16px_rgba(5,46,39,0.06)] ${
        isPlaying ? "ring-2 ring-primary/50" : ""
      }`}
    >
      <CardContent className="p-6 max-lg:p-4">
        <div className="mb-4 flex items-start justify-between gap-4">
          <Badge variant="secondary" className="shrink-0 max-lg:grid max-lg:h-9 max-lg:w-9 max-lg:place-items-center max-lg:rounded-full max-lg:bg-[var(--m-sand)] max-lg:p-0 max-lg:text-sm max-lg:text-[var(--m-amber)]">
            {verse.verseNumber}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBookmark}
            className="shrink-0 transition-transform duration-150 touch-manipulation active:scale-90 max-lg:h-11 max-lg:w-11 max-lg:rounded-full"
            aria-label={bookmarked ? "Ondoa alama" : "Weka alama"}
          >
            {bookmarked ? <BookmarkCheck className="h-5 w-5 text-primary" /> : <Bookmark className="h-5 w-5" />}
          </Button>
        </div>

        <div className="space-y-4">
          <p dir="rtl" className="arabic-text max-lg:text-center text-foreground leading-loose max-lg:text-[28px] max-lg:leading-[1.95] max-lg:text-[var(--m-ink)]">
            {verse.arabicText}
          </p>

          <p className="text-left text-base leading-relaxed text-foreground max-lg:rounded-xl max-lg:bg-[var(--m-paper)] max-lg:px-3.5 max-lg:py-3 max-lg:text-[13.5px] max-lg:leading-[1.7]">
            {verse.translation}
          </p>

          {/* Recitation: play control + the narrator (reciter) of this ayah */}
          {canPlay && (
            <div
              className={`flex items-center gap-3 rounded-xl border px-3 py-2 max-lg:min-h-11 ${
                isPlaying
                  ? "border-primary/40 bg-primary/5"
                  : "border-dashed border-[var(--m-line)] bg-[var(--m-paper)]"
              }`}
            >
              <Button
                variant="ghost"
                size="icon"
                onClick={onTogglePlay}
                className="h-9 w-9 shrink-0 rounded-full transition-transform duration-150 touch-manipulation active:scale-90"
                aria-label={isPlaying ? `Simamiza aya ${verse.verseNumber}` : `Sikiliza aya ${verse.verseNumber}`}
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 text-primary" fill="currentColor" />
                ) : (
                  <Play className="h-4 w-4 text-primary" fill="currentColor" />
                )}
              </Button>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Msomaji</p>
                <p className="truncate text-[13px] font-semibold text-foreground">{reciterName}</p>
              </div>
              <span className="shrink-0 text-[11px] font-semibold text-muted-foreground max-lg:hidden">
                {isPlaying ? "Inasikilizwa…" : "Sikiliza"}
              </span>
            </div>
          )}

          {verse.tafsir && (
            <Collapsible open={showTafsir} onOpenChange={setShowTafsir}>
              <CollapsibleTrigger asChild>
                <Button variant="outline" className="w-full bg-transparent transition-transform duration-150 touch-manipulation active:scale-[0.98] max-lg:min-h-11 max-lg:rounded-xl" size="sm">
                  {showTafsir ? (
                    <>
                      <ChevronUp className="mr-2 h-4 w-4" />
                      Ficha Tafsiri
                    </>
                  ) : (
                    <>
                      <ChevronDown className="mr-2 h-4 w-4" />
                      Onyesha Tafsiri
                    </>
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-4">
                <div className="rounded-lg bg-muted p-4 max-lg:rounded-xl max-lg:border max-lg:border-[var(--m-line)] max-lg:bg-[var(--m-paper)]">
                  <p className="text-sm leading-relaxed text-muted-foreground">{verse.tafsir}</p>
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}

          <div className="flex items-center gap-2 border-t border-dashed pt-3 max-lg:border-[var(--m-line)]">
            <Button variant="outline" size="sm" onClick={handleCopy} className="flex-1 bg-transparent transition-transform duration-150 touch-manipulation active:scale-95 max-lg:min-h-11 max-lg:rounded-full">
              <Copy className="mr-2 h-4 w-4" />
              Nakili
            </Button>
            <Button variant="outline" size="sm" onClick={handleShare} className="flex-1 bg-transparent transition-transform duration-150 touch-manipulation active:scale-95 max-lg:min-h-11 max-lg:rounded-full">
              <Share2 className="mr-2 h-4 w-4" />
              Shiriki
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
