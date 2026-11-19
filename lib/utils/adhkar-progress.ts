"use client"

export const ADHKAR_PROGRESS_STORAGE_KEY = "tafakuri-adhkar-progress"
export const ADHKAR_PROGRESS_EVENT = "tafakuri:adhkar-progress"

export type AdhkarProgress = Record<string, number>
let memoryProgress: AdhkarProgress = {}
let memoryFallbackActive = false

export function readAdhkarProgress(): AdhkarProgress {
  if (typeof window === "undefined") return {}
  if (memoryFallbackActive) return { ...memoryProgress }
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(ADHKAR_PROGRESS_STORAGE_KEY) ?? "{}")
    if (!value || typeof value !== "object" || Array.isArray(value)) return {}
    memoryProgress = Object.fromEntries(
      Object.entries(value).filter((entry): entry is [string, number] =>
        typeof entry[1] === "number" && Number.isFinite(entry[1]) && entry[1] >= 0,
      ),
    )
    return { ...memoryProgress }
  } catch {
    return { ...memoryProgress }
  }
}

function persistCount(id: string, count: number) {
  const next = { ...readAdhkarProgress(), [id]: Math.max(0, Math.floor(count)) }
  memoryProgress = next
  try {
    window.localStorage.setItem(ADHKAR_PROGRESS_STORAGE_KEY, JSON.stringify(next))
    memoryFallbackActive = false
  } catch {
    // The in-memory copy keeps this tab usable when storage is unavailable.
    memoryFallbackActive = true
  }
  window.dispatchEvent(new Event(ADHKAR_PROGRESS_EVENT))
}

function withAdhkarLock<T>(operation: () => T): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request<T>("tafakuri-adhkar-progress", operation)
  }
  return Promise.resolve(operation())
}

export function writeAdhkarProgress(id: string, count: number) {
  if (typeof window === "undefined") return Promise.resolve(0)
  return withAdhkarLock(() => {
    persistCount(id, count)
    return Math.max(0, Math.floor(count))
  })
}

export function incrementAdhkarProgress(id: string, maxCount: number) {
  if (typeof window === "undefined") return Promise.resolve({ count: 0, completedNow: false })
  return withAdhkarLock(() => {
    const current = readAdhkarProgress()[id] ?? 0
    const next = Math.min(maxCount, current + 1)
    persistCount(id, next)
    return { count: next, completedNow: current < maxCount && next === maxCount }
  })
}
