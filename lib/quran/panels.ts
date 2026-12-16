// Shared Mus'haf page grouping (mockups 12–15): the reader's flowing view
// and the full-screen focus mode both group ayat into page panels, so the
// logic lives here instead of being duplicated.

import { quranJuzList } from "@/lib/quran-juz"
import type { ReaderVerse } from "@/lib/quran/types"

export interface Panel {
  id: string
  page: number | null
  surahId: number
  verses: ReaderVerse[]
}

export const BASMALA = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ"

export function juzArabicName(juz: number): string {
  return quranJuzList.find((j) => j.number === juz)?.arabicName ?? ""
}

/**
 * Group ayat into panels: a new panel starts when the mushaf page changes
 * OR the surah changes (so each panel has one surah header/banner).
 */
export function groupVersesIntoPanels(verses: ReaderVerse[]): Panel[] {
  const groups: Panel[] = []
  for (const verse of verses) {
    const page = verse.page ?? null
    const last = groups[groups.length - 1]
    if (last && last.page === page && last.surahId === verse.surahNumber) {
      last.verses.push(verse)
    } else {
      groups.push({
        id: `${page ?? "p"}-${verse.surahNumber}-${groups.length}`,
        page,
        surahId: verse.surahNumber,
        verses: [verse],
      })
    }
  }
  return groups
}
