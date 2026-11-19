"use client"

import { useEffect, useState } from "react"
import { LAST_READ_EVENT, readLastRead, type LastRead } from "@/lib/utils/last-read"

/** Reactive "last read" record; null until localStorage has data. */
export function useLastRead(): LastRead | null {
  const [last, setLast] = useState<LastRead | null>(null)

  useEffect(() => {
    const refresh = () => setLast(readLastRead())
    refresh()
    window.addEventListener(LAST_READ_EVENT, refresh)
    return () => window.removeEventListener(LAST_READ_EVENT, refresh)
  }, [])

  return last
}
