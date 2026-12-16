"use client"

import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Pause, Play, Settings, SkipBack, SkipForward, X } from "lucide-react"
import { BASMALA, groupVersesIntoPanels, juzArabicName, type Panel } from "@/lib/quran/panels"
import { pagePalette, type PageColor } from "@/lib/quran/page-palette"
import type { ReciterOption } from "@/lib/quran/catalog"
import type { ReaderVerse } from "@/lib/quran/types"
import type { Surah } from "@/lib/types"

interface MushafFocusProps {
  surah: Surah
  verses: ReaderVerse[]
  /** Verse key currently loaded in the ayah player (highlight). */
  playingKey: string | null
  /** Whether the player is actively playing (pause vs play icon). */
  isPlaying: boolean
  /** Verse used by the transport row when nothing is loaded yet. */
  currentVerse: ReaderVerse | null
  reciter: ReciterOption
  /** Page paper colour — light (mockup 14) or night (mockup 15). */
  pageColor: PageColor
  /** Mushaf page currently crossing the viewport (tbar "Ukurasa N"). */
  page: number | null
  /** Juz (1-30) of the current position. */
  juz: number
  onTogglePlay: (verse: ReaderVerse) => void
  onPrev: () => void
  onNext: () => void
  /** Reports the page crossing the viewport back to the reader topbar. */
  onPageChange: (page: number) => void
  onOpenSheet: () => void
  /** Exit focus mode (back to the Mus'haf view). */
  onClose: () => void
}

/**
 * "Skrini nzima" full-screen reading mode (mockups 14/15): one mushaf page
 * per screen with gentle scroll snapping, an overlay topbar (close · surah
 * title · settings) and a bottom transport bar (page progress, qari chip,
 * prev/play/next, Aya N). Tapping the paper hides both bars for the pure
 * focus state of mockup 14; the page colour setting switches light/night.
 */
export function MushafFocus({
  surah,
  verses,
  playingKey,
  isPlaying,
  currentVerse,
  reciter,
  pageColor,
  page,
  juz,
  onTogglePlay,
  onPrev,
  onNext,
  onPageChange,
  onOpenSheet,
  onClose,
}: MushafFocusProps) {
  const palette = pagePalette(pageColor)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const panelRefs = useRef<(HTMLElement | null)[]>([])
  const lastPageRef = useRef<number | null>(null)
  // Mockup 14 starts with the bars hidden; tapping the paper toggles them.
  const [controls, setControls] = useState(true)

  const panels = useMemo<Panel[]>(() => groupVersesIntoPanels(verses), [verses])

  // Lock the page behind the overlay while focus mode is open.
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  // Escape closes focus mode.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  // Start on the page the reader was showing.
  useEffect(() => {
    const target =
      panels.findIndex((panel) => panel.verses.some((verse) => verse.id === currentVerse?.id)) ?? -1
    const el = target >= 0 ? panelRefs.current[target] : null
    el?.scrollIntoView({ block: "start" })
    // Mount-only: user scrolling takes over afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Report the page crossing the viewport middle (same pattern as MushafView).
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
        const next = Number((best as HTMLElement).dataset.page)
        if (next && next !== lastPageRef.current) {
          lastPageRef.current = next
          onPageChange(next)
        }
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: 0 },
    )
    for (const el of els) observer.observe(el)
    return () => observer.disconnect()
  }, [panels.length, onPageChange])

  const pageNumber = page ?? panels[0]?.page ?? 1
  const progress = Math.min(100, Math.round((pageNumber / 604) * 100))
  const activeNumber = playingKey
    ? Number(playingKey.split(":")[1])
    : (currentVerse?.verseNumber ?? null)

  const glButton =
    "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/12 text-white outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-[#C8A04A]"

  return (
    <div className="fixed inset-0 z-[65] flex flex-col" style={{ background: palette.bg }}>
      {/* Overlay topbar (mockup 15 ".tbar") */}
      <header
        className="flex items-center gap-2.5 px-3.5 pb-5 pt-6 text-white"
        style={{ background: "linear-gradient(180deg, rgba(3,22,18,0.98) 62%, rgba(3,22,18,0))" }}
      >
        <button type="button" onClick={onClose} aria-label="Funga skrini nzima" className={glButton}>
          <X aria-hidden="true" className="h-5 w-5" strokeWidth={2.4} />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <b className="font-fraunces block truncate text-[17px] leading-tight">{surah.name}</b>
          <span className="text-[11.5px] text-[#A9C9BF]">
            Ukurasa {pageNumber} · Juzu {juz}
          </span>
        </div>
        <button type="button" onClick={onOpenSheet} aria-label="Mipangilio ya kusoma" className={glButton}>
          <Settings aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
        </button>
      </header>

      {/* One page per screen, gentle scroll snapping between pages */}
      <div
        ref={scrollRef}
        onClick={() => setControls((value) => !value)}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-24 pt-1 [scrollbar-width:none] snap-y snap-proximity [&::-webkit-scrollbar]:hidden"
      >
        {panels.map((panel, index) => {
          const prev = panels[index - 1]
          const showBanner = panel.surahId !== 9 && (!prev || prev.surahId !== panel.surahId)
          const panelJuz = panel.verses[0]?.juz ?? 1

          return (
            <section
              key={panel.id}
              ref={(el) => {
                panelRefs.current[index] = el
              }}
              data-page={panel.page ?? ""}
              onClick={(event) => event.stopPropagation()}
              style={{
                background: palette.bg,
                borderColor: palette.border,
                boxShadow: `0 0 0 5px ${palette.inset} inset, 0 0 0 6px ${palette.ring} inset`,
              }}
              className="relative mb-3 min-h-full snap-start rounded-[22px] border-2 px-5 pb-10 pt-4"
            >
              {/* Page header: juz (left) · surah (right) */}
              <div
                className="flex justify-between border-b pb-1.5 text-[14px] font-bold"
                style={{ color: palette.accent, borderBottomColor: palette.ring }}
              >
                <span dir="rtl" aria-hidden="true" className="arabic-text">
                  {juzArabicName(panelJuz)}
                </span>
                <span dir="rtl" aria-hidden="true" className="arabic-text">
                  {surah.arabicName}
                </span>
              </div>

              {/* Basmala banner at each surah start */}
              {showBanner && (
                <div
                  className="mx-auto mb-1.5 mt-3.5 grid h-[52px] w-full place-items-center rounded-lg border-[1.5px] text-[28px] font-bold"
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

              {/* Justified Uthmani text — tap an ayah to recite it */}
              <p
                dir="rtl"
                className="arabic-text mt-3 text-justify leading-[2.35] [text-align-last:center]"
                style={{ fontSize: "var(--arabic-size, 31px)", color: palette.ink }}
              >
                {panel.verses.map((verse) => {
                  const active = playingKey === verse.id
                  return (
                    <Fragment key={verse.id}>
                      <span
                        onClick={(event) => {
                          event.stopPropagation()
                          onTogglePlay(verse)
                        }}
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
                          className="mx-1 inline-grid place-items-center rounded-full border-[1.5px] align-middle font-bold [direction:ltr]"
                          style={{
                            width: "1.15em",
                            height: "1.15em",
                            fontSize: "0.42em",
                            borderColor: palette.border,
                            background: palette.markerBg,
                            color: palette.accent,
                          }}
                        >
                          {verse.verseNumber}
                        </span>
                      </span>
                      {" "}
                    </Fragment>
                  )
                })}
              </p>

              {/* Page number */}
              {panel.page !== null && (
                <div
                  className="absolute inset-x-0 bottom-3 text-center text-[13px] font-bold"
                  style={{ color: palette.accent }}
                >
                  {panel.page}
                </div>
              )}
            </section>
          )
        })}
      </div>

      {/* Progress line (mockup 14 ".rl") — visible with the bars hidden */}
      {!controls && (
        <div className="pointer-events-none absolute inset-x-[34px] bottom-[34px] h-[3px] rounded-[3px] bg-[rgba(200,160,74,0.25)]">
          <i className="block h-full rounded-[3px] bg-[#C8A04A]" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* Bottom transport bar (mockup 15 ".bbar") */}
      {controls && (
        <div className="absolute inset-x-3 bottom-4 z-10 rounded-[24px] border border-[rgba(200,160,74,0.55)] bg-[#052E27] px-3.5 pb-3.5 pt-3 text-white shadow-[0_14px_34px_rgba(0,0,0,0.5)]">
          <div className="flex items-center gap-2.5 text-[11.5px] font-semibold text-[#A9C9BF]">
            <span>{pageNumber}</span>
            <div className="relative h-[5px] flex-1 rounded-[5px] bg-white/20">
              <i
                className="absolute inset-y-0 left-0 rounded-[5px] bg-[#C8A04A]"
                style={{ width: `${progress}%` }}
              />
              <b
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E4C375]"
                style={{ left: `${progress}%` }}
              />
            </div>
            <span>604</span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onOpenSheet}
              className="flex min-w-0 items-center gap-2 rounded-full px-1 py-1 text-[12px] font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
            >
              <span
                aria-hidden="true"
                className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-[12px] font-bold text-[#052E27]"
                style={{ background: "linear-gradient(135deg, #E4C375, #B38A35)" }}
              >
                {reciter.initials}
              </span>
              <span className="truncate">{reciter.short}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Aya iliyotangulia"
                className="grid h-[38px] w-[38px] place-items-center rounded-full bg-white/12 text-white outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
              >
                <SkipBack aria-hidden="true" className="h-5 w-5" fill="currentColor" />
              </button>
              <button
                type="button"
                onClick={() => currentVerse && onTogglePlay(currentVerse)}
                disabled={!currentVerse}
                aria-label={isPlaying ? "Simamisha recitation" : "Cheza recitation"}
                className="grid h-[46px] w-[46px] place-items-center rounded-full bg-[#C8A04A] text-[#052E27] outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-70"
              >
                {isPlaying ? (
                  <Pause aria-hidden="true" className="h-5 w-5" fill="currentColor" />
                ) : (
                  <Play aria-hidden="true" className="ml-0.5 h-5 w-5" fill="currentColor" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Aya inayofuata"
                className="grid h-[38px] w-[38px] place-items-center rounded-full bg-white/12 text-white outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
              >
                <SkipForward aria-hidden="true" className="h-5 w-5" fill="currentColor" />
              </button>
            </div>

            <div className="w-16 shrink-0 text-right text-[12px] font-bold text-[#E4C375]">
              {activeNumber !== null ? `Aya ${activeNumber}` : "Aya"}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
