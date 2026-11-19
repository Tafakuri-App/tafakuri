"use client"

import { useEffect } from "react"
import { readLastRead, writeLastRead } from "@/lib/utils/last-read"

interface LastReadWriterProps {
  surahId: number
  surahName: string
}

/**
 * Mounted inside a surah reader page. Records the visit and the user's
 * scroll progress through the surah so the /quran page can offer a
 * "continue reading" resume card.
 */
export function LastReadWriter({ surahId, surahName }: LastReadWriterProps) {
  useEffect(() => {
    let percent = 0
    let restoreFrame = 0
    let finishRestoreFrame = 0

    const compute = () => {
      const doc = document.documentElement
      const scrollable = doc.scrollHeight - window.innerHeight
      percent = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0
    }

    const previous = readLastRead()
    const shouldResume =
      new URLSearchParams(window.location.search).get("resume") === "1" &&
      previous?.surahId === surahId
    let resumeRestored = !shouldResume

    if (shouldResume && previous) {
      restoreFrame = window.requestAnimationFrame(() => {
        finishRestoreFrame = window.requestAnimationFrame(() => {
          const doc = document.documentElement
          const scrollable = Math.max(0, doc.scrollHeight - window.innerHeight)
          window.scrollTo(0, scrollable * previous.percent)
          compute()
          resumeRestored = true
          writeLastRead({ surahId, surahName, percent })
        })
      })
    } else {
      compute()
      writeLastRead({ surahId, surahName, percent })
    }

    let timer: ReturnType<typeof setTimeout> | null = null
    const onScroll = () => {
      if (timer) return
      timer = setTimeout(() => {
        timer = null
        compute()
        writeLastRead({ surahId, surahName, percent })
      }, 800)
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.cancelAnimationFrame(restoreFrame)
      window.cancelAnimationFrame(finishRestoreFrame)
      if (timer) clearTimeout(timer)
      if (resumeRestored) {
        compute()
        writeLastRead({ surahId, surahName, percent })
      }
    }
  }, [surahId, surahName])

  return null
}
