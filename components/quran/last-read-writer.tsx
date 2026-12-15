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
 * progress, the topmost visible ayah and its mushaf page so the /quran
 * resume card can show exactly where the reader stopped ("Ukurasa N · Aya X
 * kati ya Y" + a truthful bar).
 *
 * Restore priority: `?aya=N` (Mus'haf tab page jump — exact anchor, retried
 * while the layout settles) over `?resume=1` (last-read anchor / percent).
 */
export function LastReadWriter({ surahId, surahName, verseCount }: LastReadWriterProps) {
  useEffect(() => {
    let percent = 0
    /** Topmost ayah currently in the viewport, when known. */
    let currentVerse: number | undefined
    /** Last known mushaf page of that ayah (read from its data-page). */
    let currentPage: number | undefined
    let restoreFrame = 0
    let finishRestoreFrame = 0
    const retryTimers: ReturnType<typeof setTimeout>[] = []

    const computePercent = () => {
      const doc = document.documentElement
      const scrollable = doc.scrollHeight - window.innerHeight
      percent = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0
    }

    const persist = () => {
      computePercent()
      // Read the page lazily from the live anchor: the view can switch
      // (card <-> mushaf) after this effect mounted and replace the nodes.
      const anchor = currentVerse ? document.getElementById(`aya-${currentVerse}`) : null
      const page = Number(anchor?.getAttribute("data-page")) || currentPage
      if (page) currentPage = page
      writeLastRead({ surahId, surahName, percent, verseNumber: currentVerse, verseCount, page })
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
    const params = new URLSearchParams(window.location.search)
    const ayaRaw = Number(params.get("aya"))
    /** Exact ayah from a page jump (?aya=N) — wins over ?resume=1. */
    const explicitAya = params.has("aya") && Number.isInteger(ayaRaw) && ayaRaw >= 1 ? ayaRaw : null
    const shouldResume =
      explicitAya === null && params.get("resume") === "1" && previous?.surahId === surahId
    const targetAya = explicitAya ?? (shouldResume && previous?.verseNumber ? previous.verseNumber : null)
    let resumeRestored = targetAya === null && !shouldResume

    const finishRestore = () => {
      computePercent()
      resumeRestored = true
      persist()
      if (explicitAya !== null) {
        // Drop ?aya= so a reload doesn't yank the reader back to the jump
        // target after the user has scrolled on.
        const next = new URLSearchParams(window.location.search)
        next.delete("aya")
        const qs = next.toString()
        window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`)
      }
    }

    /** True when the anchor is in (or above) the viewport after a jump. */
    const anchorPlaced = (n: number): boolean => {
      const anchor = document.getElementById(`aya-${n}`)
      if (!anchor) return false
      const rect = anchor.getBoundingClientRect()
      return rect.top <= window.innerHeight && rect.bottom >= 0
    }

    let attempts = 0
    const runRestore = () => {
      if (targetAya !== null) {
        const anchor = document.getElementById(`aya-${targetAya}`)
        if (anchor) {
          anchor.scrollIntoView({ block: "start" })
          currentVerse = targetAya
          if (anchorPlaced(targetAya)) {
            finishRestore()
            return
          }
        }
        // Anchor missing or the layout still settling — retry twice.
        if (attempts < 2) {
          const delay = attempts === 0 ? 600 : 1500
          attempts += 1
          retryTimers.push(setTimeout(runRestore, delay))
          return
        }
        // Never appeared (bad ?aya) — keep the top of the surah.
        finishRestore()
        return
      }
      if (shouldResume && previous) {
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
        finishRestore()
        return
      }
      persist()
    }

    if (targetAya !== null || shouldResume) {
      restoreFrame = window.requestAnimationFrame(() => {
        finishRestoreFrame = window.requestAnimationFrame(runRestore)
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
      for (const t of retryTimers) clearTimeout(t)
      if (timer) clearTimeout(timer)
      if (resumeRestored) persist()
    }
  }, [surahId, surahName, verseCount])

  return null
}
