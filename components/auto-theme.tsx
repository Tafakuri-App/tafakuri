"use client"

import { useEffect } from "react"
import { useTheme } from "next-themes"

/** localStorage key recording when the user last toggled the theme by hand. */
export const THEME_MANUAL_AT_KEY = "tafakuri_theme_manual_at"

/**
 * Call from the manual theme toggles (header + mobile drawer). Auto-switching
 * then leaves the user's choice alone until the next sunrise/sunset boundary.
 */
export function markThemeManual() {
  try {
    localStorage.setItem(THEME_MANUAL_AT_KEY, String(Date.now()))
  } catch {
    // Storage unavailable (private mode) — manual choice just won't persist.
  }
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number)
  return h * 60 + (m || 0)
}

function resolveTheme(sunrise: string, sunset: string): "light" | "dark" {
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const sunriseMin = timeToMinutes(sunrise)
  const sunsetMin = timeToMinutes(sunset)
  return nowMin >= sunriseMin && nowMin < sunsetMin ? "light" : "dark"
}

/** Epoch ms of the most recent sunrise/sunset boundary at or before `now`. */
function lastBoundaryMs(sunrise: string, sunset: string, now: Date): number {
  const bounds = [timeToMinutes(sunrise), timeToMinutes(sunset)]
  const nowMs = now.getTime()
  let best = 0
  for (const dayOffset of [0, -1]) {
    const day = new Date(now)
    day.setDate(day.getDate() + dayOffset)
    day.setHours(0, 0, 0, 0)
    for (const b of bounds) {
      const ts = day.getTime() + b * 60_000
      if (ts <= nowMs && ts > best) best = ts
    }
  }
  return best
}

function readManualAt(): number {
  try {
    return Number(localStorage.getItem(THEME_MANUAL_AT_KEY) ?? 0) || 0
  } catch {
    return 0
  }
}

interface AutoThemeProps {
  sunrise: string
  sunset: string
}

// Automatic sunrise/sunset theme, for the new mobile layout and desktop alike:
// - applies the time-correct theme on load,
// - re-applies at each sunrise/sunset boundary while the app stays open,
// - but respects a manual toggle (header / Zaidi drawer) until the NEXT
//   boundary passes, so the switch stays predictable both ways.
export function AutoTheme({ sunrise, sunset }: AutoThemeProps) {
  const { setTheme, resolvedTheme } = useTheme()

  // Keep the browser/OS chrome color (meta theme-color) in sync — the
  // static viewport.themeColor in app/layout.tsx can't follow the class
  // theme by itself.
  useEffect(() => {
    if (!resolvedTheme) return
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute("content", resolvedTheme === "dark" ? "#071a15" : "#f1f4ee")
  }, [resolvedTheme])

  useEffect(() => {
    const apply = () => {
      const manualAt = readManualAt()
      // User toggled after the last boundary: their choice stands.
      if (manualAt && manualAt > lastBoundaryMs(sunrise, sunset, new Date())) return
      setTheme(resolveTheme(sunrise, sunset))
      if (manualAt) {
        try {
          localStorage.removeItem(THEME_MANUAL_AT_KEY)
        } catch {
          // Ignore — the flag simply stays until the next successful write.
        }
      }
    }

    // Apply immediately on load (unless a manual choice is still pending)
    apply()

    // Re-arm a timer for every subsequent sunrise/sunset transition so the
    // theme keeps flipping while the app stays open overnight.
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
      const sunriseMin = timeToMinutes(sunrise)
      const sunsetMin = timeToMinutes(sunset)
      const FULL_DAY = 24 * 60
      const minutesUntilNext = Math.min(
        ...[sunriseMin, sunsetMin].map((t) => (t > nowMin ? t - nowMin : t + FULL_DAY - nowMin)),
      )
      timer = setTimeout(
        () => {
          apply()
          schedule()
        },
        Math.max(1, minutesUntilNext) * 60_000,
      )
    }
    schedule()

    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sunrise, sunset])

  return null
}
