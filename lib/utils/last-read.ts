/**
 * "Last read" state shared between the surah reader (writer) and the
 * /quran resume card (reader), persisted in localStorage.
 */

export const LAST_READ_KEY = "tafakuri-last-read"
/** Custom event fired on window whenever the last-read record changes. */
export const LAST_READ_EVENT = "tafakuri:last-read"

export interface LastRead {
  surahId: number
  surahName: string
  /** Reading progress through the surah, 0-1. */
  percent: number
  /** Topmost ayah visible when reading stopped (1-based), when known. */
  verseNumber?: number
  /** Total ayat in the surah, for "Aya X kati ya N" display. */
  verseCount?: number
  /** Madani mushaf page (1-604) of the topmost visible ayah, when known. */
  page?: number
  /** Epoch ms of the last visit (for future "recent" lists). */
  ts: number
}

export function readLastRead(): LastRead | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(LAST_READ_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as LastRead
    if (!parsed?.surahId || !parsed?.surahName) return null
    return parsed
  } catch {
    return null
  }
}

export function writeLastRead(data: Omit<LastRead, "ts">) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(LAST_READ_KEY, JSON.stringify({ ...data, ts: Date.now() }))
    window.dispatchEvent(new Event(LAST_READ_EVENT))
  } catch {
    // Private mode / storage full — non-critical feature, ignore.
  }
}
