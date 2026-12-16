"use client"

// Shared playback behaviour for a list of ayat — used by both the surah
// reader (/quran/[id]) and the Sauti Qur'ani player, which play the same
// normalized ReaderVerse payloads through the same ayahPlayer engine.

import { useCallback, useEffect, useRef } from "react"
import { ayahPlayer } from "@/lib/quran/ayah-player"
import type { ReaderVerse } from "@/lib/quran/types"

interface AyahChainOptions {
  /** Ordered ayat of the current surah. */
  verses: ReaderVerse[]
  /** Verse key currently loaded in the player — resets the repeat budget. */
  verseKey: string | null
  /** Times each ayah repeats before advancing (0 = unlimited). */
  repeat: number
  /** Auto-advance to the next ayah when one finishes. */
  autoNext: boolean
}

/**
 * Repeat / auto-advance chain: when an ayah finishes, replay it `repeat`
 * times (0 = forever), then move to the next ayah with audio when `autoNext`
 * is on. Registers with ayahPlayer.onEnded and unregisters on cleanup.
 */
export function useAyahChain({ verses, verseKey, repeat, autoNext }: AyahChainOptions): void {
  // Additional plays of the current ayah left before the chain may advance.
  const repeatLeft = useRef(0)

  // Reset the budget whenever a new ayah starts (or the repeat setting changes).
  useEffect(() => {
    repeatLeft.current = repeat > 0 ? repeat - 1 : 0
  }, [verseKey, repeat])

  useEffect(() => {
    return ayahPlayer.onEnded((key) => {
      const index = verses.findIndex((v) => v.id === key)
      if (index < 0) return
      const current = verses[index]
      if (repeat === 0) {
        // Bila kikomo — replay forever (auto-advance never kicks in).
        if (current.audioUrl) void ayahPlayer.play(current.id, current.audioUrl)
        return
      }
      if (repeatLeft.current > 0) {
        repeatLeft.current -= 1
        if (current.audioUrl) void ayahPlayer.play(current.id, current.audioUrl)
        return
      }
      if (!autoNext) return
      const next = verses.slice(index + 1).find((v) => v.audioUrl)
      if (next?.audioUrl) void ayahPlayer.play(next.id, next.audioUrl)
    })
  }, [verses, repeat, autoNext])
}

interface AyahTransport {
  /** Ordered ayat of the current surah. */
  verses: ReaderVerse[]
  /** Ayah to drive the transport row with when nothing is loaded yet. */
  currentVerse: ReaderVerse | null
}

/**
 * Transport controls over a verse list: toggle the current (or a tapped)
 * ayah, step to the nearest ayah with audio in either direction, and start
 * the surah from its first playable ayah.
 */
export function useAyahTransport({ verses, currentVerse }: AyahTransport): {
  togglePlay: (verse?: ReaderVerse) => void
  step: (delta: number) => void
  playSurah: () => void
} {
  const togglePlay = useCallback(
    (verse?: ReaderVerse) => {
      const target = verse ?? currentVerse
      if (!target?.audioUrl) return
      void ayahPlayer.play(target.id, target.audioUrl)
    },
    [currentVerse],
  )

  /** Nearest ayah with audio in the given direction (−1 previous, +1 next). */
  const step = useCallback(
    (delta: number) => {
      const index = currentVerse ? verses.findIndex((v) => v.id === currentVerse.id) : -1
      const order =
        delta > 0
          ? verses.slice(index + 1)
          : verses.slice(0, index < 0 ? verses.length : index).reverse()
      const target = order.find((v) => v.audioUrl)
      if (target?.audioUrl) void ayahPlayer.play(target.id, target.audioUrl)
    },
    [verses, currentVerse],
  )

  const playSurah = useCallback(() => {
    const first = verses.find((v) => v.audioUrl)
    if (first?.audioUrl) void ayahPlayer.play(first.id, first.audioUrl)
  }, [verses])

  return { togglePlay, step, playSurah }
}
