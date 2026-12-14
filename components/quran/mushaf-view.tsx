"use client"

import { useState } from "react"
import { Play, Pause, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { ReaderVerse } from "@/lib/quran/types"

interface MushafViewProps {
  surahId: number
  verses: ReaderVerse[]
  /** Verse key currently loaded in the ayah player (highlight). */
  playingKey: string | null
  /** Whether the player is actively playing (pause vs play icon). */
  isPlaying: boolean
  /** Author of the selected translation, shown in the reveal sheet. */
  translationAuthor: string
  /** Reciter (narrator) name, shown in the reveal sheet. */
  reciterName: string
  onTogglePlay: (verse: ReaderVerse) => void
}

/**
 * Mushaf reading mode: one flowing RTL column of Uthmani text with ornate
 * ayah-end markers. Tapping an ayah opens a sheet with its translation and
 * recitation control; the ayah being recited is highlighted in the flow.
 */
export function MushafView({
  surahId,
  verses,
  playingKey,
  isPlaying,
  translationAuthor,
  reciterName,
  onTogglePlay,
}: MushafViewProps) {
  const [revealed, setRevealed] = useState<ReaderVerse | null>(null)

  return (
    <>
      <div className="overflow-hidden rounded-[22px] border border-[#C8A04A]/35 bg-[var(--m-paper)] shadow-[0_10px_24px_rgba(5,46,39,0.08)]">
        {/* Page header strip */}
        <div className="flex items-center justify-between border-b border-dashed border-[#C8A04A]/40 px-4 py-2 max-lg:px-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C8A04A]">Mushaf</span>
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <Info aria-hidden="true" className="h-3 w-3" />
            Gusa aya kuona tafsiri
          </span>
        </div>

        <div className="px-4 py-5 max-lg:px-3.5 max-lg:py-4">
          {surahId !== 1 && surahId !== 9 && (
            <p
              dir="rtl"
              className="arabic-text mb-4 text-center text-[24px] leading-[1.9] text-[var(--m-ink)] max-lg:text-[21px]"
            >
              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
            </p>
          )}

          <p
            dir="rtl"
            className="arabic-text text-justify text-[26px] leading-[2.5] text-[var(--m-ink)] max-lg:text-[22px] max-lg:leading-[2.3]"
          >
            {verses.map((verse) => {
              const active = playingKey === verse.id
              const open = revealed?.id === verse.id
              return (
                <span
                  key={verse.id}
                  id={`aya-${verse.verseNumber}`}
                  onClick={() => setRevealed(open ? null : verse)}
                  className={`cursor-pointer rounded-md px-1 transition-colors ${
                    active
                      ? "bg-[#C8A04A]/30"
                      : open
                        ? "bg-primary/10"
                        : "hover:bg-[#C8A04A]/10"
                  }`}
                >
                  {verse.arabicText}
                  <span aria-hidden="true" className="mx-1 text-[0.72em] text-[#C8A04A]">
                    ﴿{verse.verseNumber}﴾
                  </span>
                </span>
              )
            })}
          </p>
        </div>
      </div>

      {/* Translation + recitation sheet for the tapped ayah */}
      <Sheet open={revealed !== null} onOpenChange={(open) => !open && setRevealed(null)}>
        <SheetContent
          side="bottom"
          className="z-[60] max-h-[70vh] overflow-y-auto rounded-t-[22px] border-t border-[#C8A04A]/40 pb-6"
        >
          <SheetHeader className="pb-0">
            <SheetTitle className="text-base">
              Aya {revealed?.verseNumber}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {translationAuthor}
              </span>
            </SheetTitle>
            <SheetDescription className="sr-only">
              Tafsiri ya aya {revealed?.verseNumber} na udhawazaji
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 px-4">
            <p
              dir="rtl"
              className="arabic-text rounded-xl bg-[var(--m-sand)] px-3.5 py-3 text-center text-[24px] leading-[2] max-lg:text-[22px]"
            >
              {revealed?.arabicText}
            </p>

            <p className="text-[14.5px] leading-relaxed text-foreground">
              {revealed?.translation}
            </p>

            {revealed?.audioUrl && (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--m-line)] px-3 py-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => revealed && onTogglePlay(revealed)}
                  className="h-10 w-10 shrink-0 rounded-full"
                  aria-label={
                    playingKey === revealed?.id && isPlaying
                      ? `Simamiza aya ${revealed?.verseNumber}`
                      : `Sikiliza aya ${revealed?.verseNumber}`
                  }
                >
                  {playingKey === revealed?.id && isPlaying ? (
                    <Pause className="h-4 w-4 text-primary" fill="currentColor" />
                  ) : (
                    <Play className="h-4 w-4 text-primary" fill="currentColor" />
                  )}
                </Button>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    Msomaji
                  </p>
                  <p className="truncate text-[13px] font-semibold">{reciterName}</p>
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
