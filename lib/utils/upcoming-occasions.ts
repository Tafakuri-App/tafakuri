// Builds the user-facing "Matukio Maalum" card list for the home page:
// admin-created occasions (from the `occasions` table) plus auto-derived
// Hijri cards (Ramadhani day-count, Eid countdowns, Ijumaa) so the section
// is engaging even before an admin has configured anything.

import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/lib/supabase/types"
import { findNextHijriOccurrence, formatHijriDate, gregorianToHijri } from "./hijri"

const DAY_MS = 86_400_000
const TIMEZONE_OFFSET_MS = 3 * 3600 * 1000 // EAT (UTC+3)

export type OccasionCardIcon = "star" | "moon" | "calendar"

export interface OccasionCardData {
  id: string
  badge: string
  title: string
  hijri: string
  note?: string
  href: string | null
  active: boolean
  icon: OccasionCardIcon
}

/** EAT calendar-day number (floored) so day math ignores time-of-day. */
function eatDayNumber(date: Date): number {
  return Math.floor((date.getTime() + TIMEZONE_OFFSET_MS) / DAY_MS)
}

function daysUntil(target: Date, now: Date): number {
  return eatDayNumber(target) - eatDayNumber(now)
}

function eatISODate(date: Date): string {
  return new Date(date.getTime() + TIMEZONE_OFFSET_MS).toISOString().slice(0, 10)
}

/** Parses a YYYY-MM-DD DB date at midday UTC to avoid timezone edge shifts. */
function parseISODate(value: string): Date {
  return new Date(`${value}T12:00:00Z`)
}

function daysToFriday(now: Date): number {
  const dow = new Date(now.getTime() + TIMEZONE_OFFSET_MS).getUTCDay()
  return (5 - dow + 7) % 7 || 7
}

const CONTENT_HREFS: Record<string, string> = {
  hadith: "/hadith",
  dua: "/dua",
  adhkar: "/adhkar",
  quran_verse: "/quran",
}

interface AdminOccasionRow {
  id: string
  name: string
  recurrence: "weekly_friday" | "date_range"
  start_date: string | null
  end_date: string | null
}

async function adminOccasionCards(
  supabase: SupabaseClient<Database>,
  occasions: AdminOccasionRow[],
  now: Date,
  hijriOffsetDays: number,
  usedAutoKeys: Set<string>,
): Promise<OccasionCardData[]> {
  const ids = occasions.map((o) => o.id)
  const { data: itemRows, error: itemError } = ids.length
    ? await supabase.from("occasion_items").select("occasion_id, content_type").in("occasion_id", ids)
    : { data: [] as Array<{ occasion_id: string; content_type: string }>, error: null }
  if (itemError) console.warn("[occasions] occasion_items fetch failed", itemError)

  const cards: OccasionCardData[] = []
  const todayISO = eatISODate(now)

  for (const occasion of occasions) {
    const href =
      (itemRows ?? [])
        .filter((item) => item.occasion_id === occasion.id)
        .map((item) => CONTENT_HREFS[item.content_type])
        .find((value) => !!value) ?? null

    if (occasion.recurrence === "weekly_friday") {
      usedAutoKeys.add("friday")
      const isFriday = new Date(now.getTime() + TIMEZONE_OFFSET_MS).getUTCDay() === 5
      cards.push({
        id: `occasion-${occasion.id}`,
        badge: isFriday ? "Leo ni Ijumaa" : "Kila Ijumaa",
        title: occasion.name,
        hijri: formatHijriDate(now, hijriOffsetDays),
        note: isFriday ? "Siku ya kupongeza Mtume (S.A.W)" : `Ijumaa ijayo baada ya siku ${daysToFriday(now)}`,
        href: href ?? "/hadith",
        active: isFriday,
        icon: "star",
      })
      continue
    }

    if (!occasion.start_date || !occasion.end_date) continue

    const startDate = parseISODate(occasion.start_date)
    const endDate = parseISODate(occasion.end_date)
    const nameLower = occasion.name.toLowerCase()
    // Only suppress the matching auto card when this occasion is actually shown.
    const claimAutoKeys = () => {
      if (/ramadh/.test(nameLower)) usedAutoKeys.add("ramadhani")
      if (/fitri/.test(nameLower)) usedAutoKeys.add("eid-fitri")
      if (/adha/.test(nameLower)) usedAutoKeys.add("eid-adha")
    }

    if (todayISO >= occasion.start_date && todayISO <= occasion.end_date) {
      claimAutoKeys()
      const daysLeft = daysUntil(endDate, now)
      cards.push({
        id: `occasion-${occasion.id}`,
        badge: "Sasa Hapa",
        title: occasion.name,
        hijri: formatHijriDate(startDate, hijriOffsetDays),
        note: daysLeft > 0 ? `Inaishia baada ya siku ${daysLeft}` : "Leo ni la mwisho",
        href,
        active: true,
        icon: "calendar",
      })
      continue
    }

    const daysToStart = daysUntil(startDate, now)
    if (daysToStart > 0 && daysToStart <= 30) {
      claimAutoKeys()
      cards.push({
        id: `occasion-${occasion.id}`,
        badge: "Makubwa",
        title: occasion.name,
        hijri: formatHijriDate(startDate, hijriOffsetDays),
        note: `Baada ya siku ${daysToStart}`,
        href,
        active: false,
        icon: "calendar",
      })
    }
  }

  return cards
}

function autoCards(now: Date, hijriOffsetDays: number, usedAutoKeys: Set<string>): OccasionCardData[] {
  const cards: OccasionCardData[] = []
  const hijri = gregorianToHijri(now, hijriOffsetDays)
  const hijriLabel = formatHijriDate(now, hijriOffsetDays)
  const isFriday = new Date(now.getTime() + TIMEZONE_OFFSET_MS).getUTCDay() === 5

  // Ramadhani — day counter while the month is on, short countdown before it.
  if (!usedAutoKeys.has("ramadhani")) {
    if (hijri.month === 9) {
      cards.push({
        id: "auto-ramadhani",
        badge: `Siku ${hijri.day}`,
        title: "Ramadhani Mbaraka",
        hijri: hijriLabel,
        note: `Siku ya ${hijri.day} ya Ramadhani`,
        href: "/quran",
        active: true,
        icon: "moon",
      })
    } else {
      const start = findNextHijriOccurrence(9, 1, hijriOffsetDays, now)
      const days = daysUntil(start, now)
      if (days > 0 && days <= 15) {
        cards.push({
          id: "auto-ramadhani",
          badge: `Baada ya siku ${days}`,
          title: "Ramadhani Mbaraka",
          hijri: formatHijriDate(start, hijriOffsetDays),
          note: "Mwezi mtukufu unakaribia",
          href: "/quran",
          active: false,
          icon: "moon",
        })
      }
    }
  }

  // Id al-Fitri — active for its 3 days, countdown in the last month.
  if (!usedAutoKeys.has("eid-fitri")) {
    if (hijri.month === 10 && hijri.day <= 3) {
      cards.push({
        id: "auto-eid-fitri",
        badge: hijri.day === 1 ? "Leo ni Id al-Fitri" : `Id al-Fitri · Siku ${hijri.day}`,
        title: "Id al-Fitri",
        hijri: hijriLabel,
        note: "Mwenyezi Mungu akubali ibada yako",
        href: "/dua",
        active: true,
        icon: "moon",
      })
    } else {
      const start = findNextHijriOccurrence(10, 1, hijriOffsetDays, now)
      const days = daysUntil(start, now)
      if (days > 0 && days <= 30) {
        cards.push({
          id: "auto-eid-fitri",
          badge: `Baada ya siku ${days}`,
          title: "Id al-Fitri",
          hijri: formatHijriDate(start, hijriOffsetDays),
          note: "Siku ya kusherehekea kumaliza Ramadhani",
          href: "/dua",
          active: false,
          icon: "moon",
        })
      }
    }
  }

  // Id al-Adha — active for its 4 days, countdown in the last month.
  if (!usedAutoKeys.has("eid-adha")) {
    if (hijri.month === 12 && hijri.day >= 10 && hijri.day <= 13) {
      cards.push({
        id: "auto-eid-adha",
        badge: hijri.day === 10 ? "Leo ni Id al-Adha" : `Id al-Adha · Siku ${hijri.day}`,
        title: "Id al-Adha",
        hijri: hijriLabel,
        note: "Siku ya kujitoa kwa ajili ya Allah",
        href: "/dua",
        active: true,
        icon: "moon",
      })
    } else {
      const start = findNextHijriOccurrence(12, 10, hijriOffsetDays, now)
      const days = daysUntil(start, now)
      if (days > 0 && days <= 30) {
        cards.push({
          id: "auto-eid-adha",
          badge: `Baada ya siku ${days}`,
          title: "Id al-Adha",
          hijri: formatHijriDate(start, hijriOffsetDays),
          note: "Siku ya kujitoa kwa ajili ya Allah",
          href: "/dua",
          active: false,
          icon: "moon",
        })
      }
    }
  }

  // Ijumaa — always present: the weekly highlight card.
  if (!usedAutoKeys.has("friday")) {
    cards.push({
      id: "auto-ijumaa",
      badge: isFriday ? "Leo ni Ijumaa" : "Kila Ijumaa",
      title: "Ijumaa",
      hijri: hijriLabel,
      note: isFriday ? "Siku ya kupongeza Mtume (S.A.W)" : `Ijumaa ijayo baada ya siku ${daysToFriday(now)}`,
      href: "/hadith",
      active: isFriday,
      icon: "star",
    })
  }

  return cards
}

/**
 * Returns the ordered "Matukio Maalum" cards: active occasions first
 * (admin-created priority order, then auto Hijri events), then upcoming
 * ones. Empty when there is nothing to show (never happens in practice —
 * the Ijumaa card is always derived).
 */
export async function getOccasionCards(
  supabase: SupabaseClient<Database>,
  hijriOffsetDays: number,
  now: Date = new Date(),
): Promise<OccasionCardData[]> {
  const { data: rows, error } = await supabase
    .from("occasions")
    .select("id, name, recurrence, start_date, end_date")
    .eq("is_active", true)
    .order("priority", { ascending: true })
  if (error) console.warn("[occasions] occasions fetch failed", error)

  const usedAutoKeys = new Set<string>()
  const adminCards = await adminOccasionCards(supabase, (rows ?? []) as AdminOccasionRow[], now, hijriOffsetDays, usedAutoKeys)
  const derivedCards = autoCards(now, hijriOffsetDays, usedAutoKeys)

  const cards = [...adminCards, ...derivedCards]
  // Active events first for engagement, keeping insertion order within each group.
  return [...cards.filter((card) => card.active), ...cards.filter((card) => !card.active)]
}
