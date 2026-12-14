"use client"

import { useEffect } from "react"
import { readLastRead, writeLastRead } from "@/lib/utils/last-read"

interface LastReadWriterProps {
  surahId: number
  surahName: string
  /** Total ayat in the surah — stored so the resume card can show
   *  "Aya X kati ya N" and restore to the exact ayah. */
  verseCount?: number
}

/**
 * Mounted inside a surah reader page. Records the visit, the user's scroll
 * progress and the topmost visible ayah so the /quran resume card can show
 * exactly where the reader stopped ("Aya X kati ya N" + a truthful bar).
 */
export function LastReadWriter({ surahId, surahName, verseCount }: LastReadWriterProps) {
  useEffect(() => {
    let percent = 0
    /** Topmost ayah currently in the viewport, when known. */
    let currentVerse: number | undefined
    let restoreFrame = 0
    let finishRestoreFrame = 0

    const computePercent = () => {
      const doc = document.documentElement
      const scrollable = doc.scrollHeight - window.innerHeight
      percent = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0
    }

    const persist = () => {
      computePercent()
      writeLastRead({ surahId, surahName, percent, verseNumber: currentVerse, verseCount })
    }

    // One debounce funnel for scroll + intersection updates so we write
    // at most once per 800ms while reading.
    let timer: ReturnType<typeof setTimeout> | null = null
    const schedulePersist = () => {
      if (timer) return
      timer = setTimeout(() => {
        timer = null
        persist()
      }, 800)
    }

    // Track visible "#aya-N" anchors (VerseCard ids / mushaf ayah spans).
    const visibleVerses = new Set<number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const match = /^aya-(\d+)$/.exec(entry.target.id)
          if (!match) continue
          const n = Number(match[1])
          if (entry.isIntersecting) visibleVerses.add(n)
          else visibleVerses.delete(n)
        }
        if (visibleVerses.size > 0) {
          currentVerse = Math.min(...visibleVerses)
          schedulePersist()
        }
      },
      { threshold: 0 },
    )
    for (const el of document.querySelectorAll('[id^="aya-"]')) observer.observe(el)

    const previous = readLastRead()
    const shouldResume =
      new URLSearchParams(window.location.search).get("resume") === "1" &&
      previous?.surahId === surahId
    let resumeRestored = !shouldResume

    if (shouldResume && previous) {
      restoreFrame = window.requestAnimationFrame(() => {
        finishRestoreFrame = window.requestAnimationFrame(() => {
          // Prefer the exact ayah anchor; fall back to scroll percent for
          // records saved before verse tracking existed.
          const anchor = previous.verseNumber
            ? document.getElementById(`aya-${previous.verseNumber}`)
            : null
          if (anchor) {
            anchor.scrollIntoView({ block: "start" })
            currentVerse = previous.verseNumber
          } else {
            const doc = document.documentElement
            const scrollable = Math.max(0, doc.scrollHeight - window.innerHeight)
            window.scrollTo(0, scrollable * previous.percent)
          }
          computePercent()
          resumeRestored = true
          persist()
        })
      })
    } else {
      persist()
    }

    const onScroll = () => schedulePersist()

    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      observer.disconnect()
      window.cancelAnimationFrame(restoreFrame)
      window.cancelAnimationFrame(finishRestoreFrame)
      if (timer) clearTimeout(timer)
      if (resumeRestored) persist()
    }
  }, [surahId, surahName, verseCount])

  return null
}
