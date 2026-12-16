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
import { BASMALA, groupVersesIntoPanels, juzArabicName, type Panel } from "@/lib/quran/panels"
import { pagePalette, type PageColor } from "@/lib/quran/page-palette"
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
  /** Page paper colour (settings sheet, mockup 16). */
  pageColor: PageColor
  onTogglePlay: (verse: ReaderVerse) => void
  onPrev: () => void
  onNext: () => void
  /** Fired with the mushaf page (1-604) of the panel crossing the viewport. */
  onPageChange: (page: number) => void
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
  pageColor,
  onTogglePlay,
  onPrev,
  onNext,
  onPageChange,
}: MushafViewProps) {
  const [revealed, setRevealed] = useState<ReaderVerse | null>(null)
  const panelRefs = useRef<(HTMLElement | null)[]>([])
  const lastPageRef = useRef<number | null>(null)

  // Group ayat into panels (shared with the focus mode — lib/quran/panels).
  const panels = useMemo<Panel[]>(() => groupVersesIntoPanels(verses), [verses])

  const palette = pagePalette(pageColor)

  // Page-wise scrolling: while the Mus'haf view is mounted the window
  // scroll snaps gently to each page top. "proximity" keeps tall pages and
  // #aya-N anchor jumps comfortable (mandatory snap would trap them).
  useEffect(() => {
    const root = document.documentElement
    const previous = root.style.scrollSnapType
    root.style.scrollSnapType = "y proximity"
    return () => {
      root.style.scrollSnapType = previous
    }
  }, [])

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
              style={{
                background: palette.bg,
                borderColor: palette.border,
                boxShadow: `0 0 0 5px ${palette.inset} inset, 0 0 0 6px ${palette.ring} inset, 0 12px 26px rgba(5,46,39,0.18)`,
              }}
              className={`mpg relative mx-3.5 mb-3 mt-2.5 min-h-[540px] rounded-[18px] border-2 px-5 pb-9 pt-4 max-lg:min-h-[max(540px,calc(100dvh_-_210px))] lg:mx-6 ${
                showFooter ? "snap-start" : ""
              }`}
            >
              {/* Page header: juz (left) · surah (right) */}
              <div
                className="flex justify-between border-b pb-1.5 text-[15px] font-bold"
                style={{ color: palette.accent, borderBottomColor: palette.ring }}
              >
                <span dir="rtl" aria-hidden="true" className="arabic-text">
                  {juzArabicName(juz)}
                </span>
                <span dir="rtl" aria-hidden="true" className="arabic-text">
                  {surahArabicName}
                </span>
              </div>

              {/* Surah banner (bismillah) at each surah start */}
              {showBanner && (
                <div
                  className="mx-auto mb-1 mt-3 grid h-[46px] w-full place-items-center rounded-lg border-[1.5px] text-[25px] font-bold"
                  style={{
                    borderColor: palette.border,
                    background: `linear-gradient(90deg, ${palette.banner[0]}, ${palette.banner[1]}, ${palette.banner[2]})`,
                    color: palette.bannerInk,
                  }}
                >
                  <span dir="rtl" aria-hidden="true" className="arabic-text leading-none">
                    {BASMALA}
                  </span>
                </div>
              )}

              {/* Flowing justified Uthmani text with circular ayah markers */}
              <p
                dir="rtl"
                className="arabic-text mt-3 text-justify leading-[2.25] [text-align-last:center] max-lg:leading-[2.1]"
                style={{ fontSize: "var(--arabic-size, 27px)", color: palette.ink }}
              >
                {panel.verses.map((verse, i) => {
                  const active = playingKey === verse.id
                  return (
                    <Fragment key={verse.id}>
                      <span
                        id={`aya-${verse.verseNumber}`}
                        data-page={verse.page}
                        onClick={() => setRevealed(revealed?.id === verse.id ? null : verse)}
                        className="cursor-pointer rounded-lg px-0.5 transition-colors"
                        style={{ background: active ? palette.highlight : undefined }}
                        onMouseEnter={(event) => {
                          if (!active) event.currentTarget.style.background = palette.hover
                        }}
                        onMouseLeave={(event) => {
                          if (!active) event.currentTarget.style.background = ""
                        }}
                      >
                        {verse.arabicText}
                        <span
                          aria-hidden="true"
                          className="mx-1 inline-grid h-[30px] w-[30px] place-items-center rounded-full border-[1.5px] align-middle text-[12px] font-bold [direction:ltr]"
                          style={{
                            borderColor: palette.border,
                            background: palette.markerBg,
                            color: palette.accent,
                          }}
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
                <div
                  className="absolute inset-x-0 bottom-2.5 text-center text-[13px] font-bold"
                  style={{ color: palette.accent }}
                >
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
