"use client"

import { useEffect } from "react"
import { X } from "lucide-react"
import { useNextPrayer } from "@/hooks/use-next-prayer"
import {
  getPrayerTimes,
  PRAYER_NAMES_SW,
  ZERO_PRAYER_OFFSETS,
  type PrayerOffsets,
} from "@/lib/utils/prayer-times"
import { cn } from "@/lib/utils"

const PRAYER_ORDER = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const

/** Today's calendar date in East Africa Time (UTC+3). */
function eatToday() {
  const eat = new Date(Date.now() + 3 * 3600 * 1000)
  return { year: eat.getUTCFullYear(), month: eat.getUTCMonth() + 1, day: eat.getUTCDate() }
}

/** Prayer time formatted for Tanzania: 24h, Africa/Dar_es_Salaam. */
export function formatPrayerTime(date: Date): string {
  return date.toLocaleTimeString("sw-TZ", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Dar_es_Salaam",
  })
}

/**
 * Rows for all five daily prayers with their times; the upcoming prayer
 * (per {@link useNextPrayer}) is highlighted. Shared by the header pill
 * dropdown and the sidebar's prayer card.
 */
export function PrayerTimesList({
  offsets = ZERO_PRAYER_OFFSETS,
  tone = "light",
  className,
}: {
  offsets?: PrayerOffsets
  /** "dark" for the night-green header pill, "light" for the sidebar sheet. */
  tone?: "light" | "dark"
  className?: string
}) {
  const next = useNextPrayer(offsets)
  const { year, month, day } = eatToday()
  const times = getPrayerTimes(year, month, day, offsets)
  const nextTime = next?.time.getTime()

  return (
    <ul className={cn("space-y-0.5", className)}>
      {PRAYER_ORDER.map((name) => {
        const time = times[name]
        const isNext = nextTime === time.getTime()
        return (
          <li
            key={name}
            className={cn(
              "flex items-center justify-between rounded-lg px-2 py-1.5",
              isNext && (tone === "dark" ? "bg-[#C8A04A]/15" : "bg-primary/10"),
            )}
          >
            <span
              className={cn(
                "text-sm",
                isNext ? "font-semibold" : tone === "dark" ? "text-[#A9C9BF]" : "text-muted-foreground",
                isNext && (tone === "dark" ? "text-[#F3E7C6]" : "text-primary"),
              )}
            >
              {PRAYER_NAMES_SW[name]}
            </span>
            <span
              className={cn(
                "text-sm tabular-nums",
                isNext && "font-semibold",
                isNext
                  ? tone === "dark"
                    ? "text-[#F3E7C6]"
                    : "text-primary"
                  : tone === "dark"
                    ? "text-white"
                    : "text-muted-foreground",
              )}
            >
              {formatPrayerTime(time)}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Absolutely-positioned panel listing every prayer, opened from the header's
 * next-prayer pill. Closes via the X button, tapping the transparent backdrop,
 * or Escape.
 */
export function PrayerTimesDropdown({
  offsets = ZERO_PRAYER_OFFSETS,
  open,
  onClose,
  className,
}: {
  offsets?: PrayerOffsets
  open: boolean
  onClose: () => void
  className?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <>
      {/* Transparent backdrop — tapping outside closes the panel. */}
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-label="Sala zote za leo"
        className={cn(
          "absolute right-0 top-[calc(100%+10px)] z-50 w-60 rounded-2xl border border-[#C8A04A]/45 bg-[#052E27] p-3 text-white shadow-[0_16px_40px_rgba(0,0,0,0.35)]",
          className,
        )}
      >
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A9C9BF]">Sala za Leo</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Funga orodha ya sala"
            className="grid h-7 w-7 place-items-center rounded-full text-[#A9C9BF] transition-colors hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <PrayerTimesList offsets={offsets} tone="dark" />
      </div>
    </>
  )
}
