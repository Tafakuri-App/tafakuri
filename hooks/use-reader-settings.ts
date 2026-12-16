"use client"

import { useCallback, useEffect, useState } from "react"
import { DEFAULT_RECITER_ID, DEFAULT_TRANSLATION_ID } from "@/lib/quran/catalog"
import type { PageColor } from "@/lib/quran/page-palette"

const STORAGE_KEY = "tafakuri-reader-settings"

export type ReaderView = "card" | "mushaf" | "focus"

export interface ReaderSettings {
  translationId: number
  reciterId: number
  view: ReaderView
  /** Playback rate (0.75 – 1.5). */
  speed: number
  /** Times each ayah repeats before advancing (0 = unlimited). */
  repeat: number
  /** Auto-advance to the next ayah when one finishes. */
  autoNext: boolean
  /** Uthmani ayah font size in px (settings-sheet slider, mockup 16). */
  arabicFontSize: number
  /** Kiswahili translation font size in px. */
  translationFontSize: number
  /** Mus'haf page paper colour — panels + focus mode. */
  pageColor: PageColor
  /** Show the translation box under each ayah (card view). */
  showTranslation: boolean
  /** Keep the screen awake while reading (Wake Lock API). */
  keepAwake: boolean
}

/** SSR-safe defaults; persisted values are applied after hydration. */
const DEFAULT_SETTINGS: ReaderSettings = {
  translationId: DEFAULT_TRANSLATION_ID,
  reciterId: DEFAULT_RECITER_ID,
  view: "card",
  speed: 1,
  repeat: 1,
  autoNext: true,
  arabicFontSize: 30,
  translationFontSize: 15,
  pageColor: "pembe",
  showTranslation: true,
  keepAwake: false,
}

const PAGE_COLORS: PageColor[] = ["pembe", "nyeupe", "sepia", "usiku"]

/**
 * Reader preferences (translation, reciter, view, playback, typography and
 * page colour) persisted in localStorage. Initial state matches SSR output
 * to avoid a hydration mismatch; saved values are applied after hydration.
 */
export function useReaderSettings(): {
  settings: ReaderSettings
  update: (patch: Partial<ReaderSettings>) => void
} {
  const [settings, setSettings] = useState<ReaderSettings>(DEFAULT_SETTINGS)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<ReaderSettings>
      setSettings((prev) => ({
        translationId: typeof parsed.translationId === "number" ? parsed.translationId : prev.translationId,
        reciterId: typeof parsed.reciterId === "number" ? parsed.reciterId : prev.reciterId,
        view: parsed.view === "mushaf" || parsed.view === "focus" ? parsed.view : "card",
        speed: typeof parsed.speed === "number" && parsed.speed >= 0.5 && parsed.speed <= 2 ? parsed.speed : prev.speed,
        repeat: typeof parsed.repeat === "number" && [0, 1, 3, 5].includes(parsed.repeat) ? parsed.repeat : prev.repeat,
        autoNext: typeof parsed.autoNext === "boolean" ? parsed.autoNext : prev.autoNext,
        arabicFontSize:
          typeof parsed.arabicFontSize === "number" && parsed.arabicFontSize >= 20 && parsed.arabicFontSize <= 44
            ? parsed.arabicFontSize
            : prev.arabicFontSize,
        translationFontSize:
          typeof parsed.translationFontSize === "number" &&
          parsed.translationFontSize >= 11 &&
          parsed.translationFontSize <= 20
            ? parsed.translationFontSize
            : prev.translationFontSize,
        pageColor:
          typeof parsed.pageColor === "string" && PAGE_COLORS.includes(parsed.pageColor as PageColor)
            ? (parsed.pageColor as PageColor)
            : prev.pageColor,
        showTranslation: typeof parsed.showTranslation === "boolean" ? parsed.showTranslation : prev.showTranslation,
        keepAwake: typeof parsed.keepAwake === "boolean" ? parsed.keepAwake : prev.keepAwake,
      }))
    } catch {
      // Private mode / corrupt value — keep defaults.
    }
  }, [])

  const update = useCallback((patch: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Private mode — settings still apply for this session.
      }
      return next
    })
  }, [])

  return { settings, update }
}
