"use client"

import { DEFAULT_ROTATION_SETTINGS, getAdhkarPeriodKey, type RotationSettings } from "@/lib/utils/rotation"

// v2: counts are scoped to a period key (EAT date + morning/evening slot)
// so every morning and every evening starts from zero. The legacy
// un-scoped key is removed on first read.
export const ADHKAR_PROGRESS_STORAGE_KEY = "tafakuri-adhkar-progress-v2"
export const LEGACY_ADHKAR_PROGRESS_STORAGE_KEY = "tafakuri-adhkar-progress"
export const ADHKAR_PROGRESS_EVENT = "tafakuri:adhkar-progress"

export type AdhkarProgress = Record<string, number>

interface StoredProgress {
  key: string
  counts: AdhkarProgress
}

// Slot boundaries are admin-configurable; the root layout pushes the
// server-loaded settings here so progress resets line up with the slots
// the UI shows. Defaults apply until then (and for the very first read).
let activeSettings: RotationSettings = DEFAULT_ROTATION_SETTINGS
let memoryProgress: AdhkarProgress = {}
let memoryKey: string | null = null
let memoryFallbackActive = false
let legacyCleanedUp = false

export function setAdhkarProgressSettings(settings: RotationSettings) {
  activeSettings = settings
}

function sanitizeCounts(value: unknown): AdhkarProgress {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, number] =>
      typeof entry[1] === "number" && Number.isFinite(entry[1]) && entry[1] >= 0,
    ),
  )
}

function readStoredCounts(periodKey: string): AdhkarProgress | null {
  try {
    const raw = window.localStorage.getItem(ADHKAR_PROGRESS_STORAGE_KEY)
    if (!raw) return {}
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== "object" || Array.isArray(value)) return {}
    const stored = value as Partial<StoredProgress>
    // Different period (new morning/evening) → start from zero.
    if (stored.key !== periodKey) return {}
    return sanitizeCounts(stored.counts)
  } catch {
    return null
  }
}

export function readAdhkarProgress(): AdhkarProgress {
  if (typeof window === "undefined") return {}
  const periodKey = getAdhkarPeriodKey(activeSettings)

  if (!legacyCleanedUp) {
    legacyCleanedUp = true
    try {
      // Drop the pre-slot-reset format so stale lifetime counts can't resurface.
      window.localStorage.removeItem(LEGACY_ADHKAR_PROGRESS_STORAGE_KEY)
    } catch {
      // Storage unavailable — the memory copy keeps this tab usable.
    }
  }

  if (memoryFallbackActive) {
    if (memoryKey !== periodKey) {
      memoryProgress = {}
      memoryKey = periodKey
    }
    return { ...memoryProgress }
  }

  const stored = readStoredCounts(periodKey)
  if (stored === null) {
    // Corrupt payload: keep this period's in-memory copy if we have one.
    return memoryKey === periodKey ? { ...memoryProgress } : {}
  }
  memoryProgress = stored
  memoryKey = periodKey
  return { ...stored }
}

function persistCount(id: string, count: number) {
  const periodKey = getAdhkarPeriodKey(activeSettings)
  const next = { ...readAdhkarProgress(), [id]: Math.max(0, Math.floor(count)) }
  const payload: StoredProgress = { key: periodKey, counts: next }
  memoryProgress = next
  memoryKey = periodKey
  try {
    window.localStorage.setItem(ADHKAR_PROGRESS_STORAGE_KEY, JSON.stringify(payload))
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
