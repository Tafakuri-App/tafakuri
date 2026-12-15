"use client"

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Pause, Play, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { quranJuzList } from "@/lib/quran-juz"
import type { ReaderVerse } from "@/lib/quran/types"

interface MushafViewProps {
  surahId: number
  verses: ReaderVerse[]
  /** Verse key currently loaded in the ayah player (highlight). */
  playingKey: string | null
  /** Whether the player is actively playing (pause vs play icon). */
  isPlaying: boolean
  /** Verse shown in the playback row when nothing is loaded yet. */
  currentVerse: ReaderVerse | null
  /** Author of the selected translation, shown in the reveal sheet. */
  translationAuthor: string
  /** Reciter (narrator) name, shown in the reveal sheet. */
  reciterName: string
  /** Arabic name of the surah — panel header (right side). */
  surahArabicName: string
  onTogglePlay: (verse: ReaderVerse) => void
  onPrev: () => void
  onNext: () => void
  /** Fired with the mushaf page (1-604) of the panel crossing the viewport. */
  onPageChange: (page: number) => void
}

interface Panel {
  id: string
  page: number | null
  surahId: number
  verses: ReaderVerse[]
}

const BASMALA = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ"

function juzArabicName(juz: number): string {
  return quranJuzList.find((j) => j.number === juz)?.arabicName ?? ""
}

/**
 * Mushaf reading mode (mockups 12/13): real page numbers group the ayat
 * into paper ".mpg" panels (gold double border, juz/surah header, surah
 * banner, justified Uthmani text with circular ayah markers, page footer).
 * The sticky-free ".rc2" row below the pages drives playback, and a
 * IntersectionObserver reports the page crossing the viewport to the topbar.
 */
export function MushafView({
  surahId,
  verses,
  playingKey,
  isPlaying,
  currentVerse,
  translationAuthor,
  reciterName,
  surahArabicName,
  onTogglePlay,
  onPrev,
  onNext,
  onPageChange,
}: MushafViewProps) {
  const [revealed, setRevealed] = useState<ReaderVerse | null>(null)
  const panelRefs = useRef<(HTMLElement | null)[]>([])
  const lastPageRef = useRef<number | null>(null)

  // Group ayat into panels: a new panel starts when the mushaf page changes
  // OR the surah changes (so each panel has one surah header/banner).
  const panels = useMemo<Panel[]>(() => {
    const groups: Panel[] = []
    for (const verse of verses) {
      const page = verse.page ?? null
      const last = groups[groups.length - 1]
      if (last && last.page === page && last.surahId === verse.surahNumber) {
        last.verses.push(verse)
      } else {
        groups.push({
          id: `${page ?? "p"}-${verse.surahNumber}-${groups.length}`,
          page,
          surahId: verse.surahNumber,
          verses: [verse],
        })
      }
    }
    return groups
  }, [verses])

  // Report the panel crossing the viewport middle (works for panels taller
  // than the screen, unlike a plain intersectionRatio threshold).
  useEffect(() => {
    const els = panelRefs.current.filter((el): el is HTMLElement => el !== null)
    if (els.length === 0) return
    const ratios = new Map<Element, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0)
        }
        let best: Element | null = null
        let bestRatio = 0
        for (const [el, ratio] of ratios) {
          if (ratio > bestRatio) {
            bestRatio = ratio
            best = el
          }
        }
        if (!best) return
        const page = Number((best as HTMLElement).dataset.page)
        if (page && page !== lastPageRef.current) {
          lastPageRef.current = page
          onPageChange(page)
        }
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: 0 },
    )
    for (const el of els) observer.observe(el)
    return () => observer.disconnect()
  }, [panels.length, onPageChange])

  const closeRevealed = useCallback((open: boolean) => {
    if (!open) setRevealed(null)
  }, [])

  const currentIndex = currentVerse
    ? verses.findIndex((v) => v.id === currentVerse.id)
    : -1
  const activeNumber = playingKey
    ? Number(playingKey.split(":")[1])
    : (currentVerse?.verseNumber ?? null)

  return (
    <>
      <div className="space-y-0">
        {panels.map((panel, index) => {
          const prev = panels[index - 1]
          const showFooter = panel.page !== null && (!prev || prev.page !== panel.page)
          const showBanner =
            panel.surahId !== 9 && (!prev || prev.surahId !== panel.surahId)
          const juz = panel.verses[0]?.juz ?? 1

          return (
            <section
              key={panel.id}
              ref={(el) => {
                panelRefs.current[index] = el
              }}
              data-page={panel.page ?? ""}
              className="mpg relative mx-3.5 mb-3 mt-2.5 min-h-[540px] rounded-[18px] border-2 border-[#C8A04A] bg-[#FBF7EA] px-5 pb-9 pt-4 shadow-[0_0_0_5px_#FBF7EA_inset,0_0_0_6px_rgba(200,160,74,0.45)_inset,0_12px_26px_rgba(5,46,39,0.18)] lg:mx-6"
            >
              {/* Page header: juz (left) · surah (right) */}
              <div className="flex justify-between border-b border-[#C8A04A]/50 pb-1.5 text-[15px] font-bold text-[#7A5C16]">
                <span dir="rtl" aria-hidden="true" className="arabic-text">
                  {juzArabicName(juz)}
                </span>
                <span dir="rtl" aria-hidden="true" className="arabic-text">
                  {surahArabicName}
                </span>
              </div>

              {/* Surah banner (bismillah) at each surah start */}
              {showBanner && (
                <div className="mx-auto mb-1 mt-3 grid h-[46px] w-full place-items-center rounded-lg border-[1.5px] border-[#C8A04A] bg-gradient-to-r from-[#F3E7C6] via-[#FBF7EA] to-[#F3E7C6] text-[25px] font-bold text-[#052E27]">
                  <span dir="rtl" aria-hidden="true" className="arabic-text leading-none">
                    {BASMALA}
                  </span>
                </div>
              )}

              {/* Flowing justified Uthmani text with circular ayah markers */}
              <p
                dir="rtl"
                className="arabic-text mt-3 text-justify text-[27px] leading-[2.25] text-[#10261F] [text-align-last:center] max-lg:text-[23px] max-lg:leading-[2.1]"
              >
                {panel.verses.map((verse, i) => {
                  const active = playingKey === verse.id
                  return (
                    <Fragment key={verse.id}>
                      <span
                        id={`aya-${verse.verseNumber}`}
                        data-page={verse.page}
                        onClick={() => setRevealed(revealed?.id === verse.id ? null : verse)}
                        className={`cursor-pointer rounded-lg px-0.5 transition-colors ${
                          active ? "bg-[rgba(200,160,74,0.32)]" : "hover:bg-[rgba(200,160,74,0.12)]"
                        }`}
                      >
                        {verse.arabicText}
                        <span
                          aria-hidden="true"
                          className="mx-1 inline-grid h-[30px] w-[30px] place-items-center rounded-full border-[1.5px] border-[#C8A04A] bg-[#FBF7EA] align-middle text-[12px] font-bold text-[#7A5C16] [direction:ltr]"
                        >
                          {verse.verseNumber}
                        </span>
                      </span>
                      {i < panel.verses.length - 1 ? " " : ""}
                    </Fragment>
                  )
                })}
              </p>

              {/* Page footer */}
              {showFooter && (
                <div className="absolute inset-x-0 bottom-2.5 text-center text-[13px] font-bold text-[#7A5C16]">
                  {panel.page}
                </div>
              )}
            </section>
          )
        })}
      </div>

      {/* Playback row (mockup ".rc2"): prev · gold "Aya N · Inacheza" · next */}
      <div className="mx-3.5 mt-3 flex items-center gap-2.5 lg:mx-6">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Aya iliyotangulia"
          className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-[var(--m-line)] bg-[var(--m-surface)] outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ChevronRight aria-hidden="true" className="h-5 w-5 text-primary" strokeWidth={2.4} />
        </button>

        <button
          type="button"
          onClick={() => currentVerse && onTogglePlay(currentVerse)}
          disabled={!currentVerse}
          className="flex h-[46px] min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-[#C8A04A] px-4 text-sm font-bold text-[#052E27] outline-none transition-transform duration-150 touch-manipulation active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-70"
        >
          {isPlaying ? (
            <Pause aria-hidden="true" className="h-4 w-4 shrink-0" fill="currentColor" />
          ) : (
            <Play aria-hidden="true" className="h-4 w-4 shrink-0" fill="currentColor" />
          )}
          <span className="truncate">
            {activeNumber !== null
              ? isPlaying
                ? `Aya ${activeNumber} · Inacheza`
                : `Cheza aya ${activeNumber}`
              : "Cheza aya"}
          </span>
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="Aya inayofuata"
          className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-[var(--m-line)] bg-[var(--m-surface)] outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ChevronLeft aria-hidden="true" className="h-5 w-5 text-primary" strokeWidth={2.4} />
        </button>
      </div>

      {/* Translation + recitation sheet for the tapped ayah */}
      <Sheet open={revealed !== null} onOpenChange={closeRevealed}>
        <SheetContent
          side="bottom"
          className="z-[70] max-h-[70vh] overflow-y-auto rounded-t-[22px] border-t border-[#C8A04A]/40 pb-6 sm:max-w-full"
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
                      ? `Simamisha aya ${revealed?.verseNumber}`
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
