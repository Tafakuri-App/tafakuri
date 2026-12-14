"use client"

import { useCallback, useEffect, useState } from "react"
import { DEFAULT_RECITER_ID, DEFAULT_TRANSLATION_ID } from "@/lib/quran/catalog"

const STORAGE_KEY = "tafakuri-reader-settings"

export type ReaderView = "card" | "mushaf"

export interface ReaderSettings {
  translationId: number
  reciterId: number
  view: ReaderView
}

/** SSR-safe defaults; persisted values are applied after hydration. */
const DEFAULT_SETTINGS: ReaderSettings = {
  translationId: DEFAULT_TRANSLATION_ID,
  reciterId: DEFAULT_RECITER_ID,
  view: "card",
}

/**
 * Reader preferences (selected translation, reciter, card vs mushaf view)
 * persisted in localStorage. Initial state matches SSR output to avoid a
 * hydration mismatch; saved values are applied in an effect.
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
        view: parsed.view === "mushaf" ? "mushaf" : "card",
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
