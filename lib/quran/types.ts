/** Normalized verse as rendered by the reader (card and mushaf views).
 *
 * Both data sources map into this shape: the Quran.com API layer
 * (lib/quran/api.ts) and the Supabase fallback (quran_verses rows), so the
 * UI never branches on where a verse came from.
 */
export interface ReaderVerse {
  /** Stable verse key — "surah:verse" (e.g. "2:255"); also the bookmark id. */
  id: string
  surahNumber: number
  verseNumber: number
  /** Uthmani Arabic text. */
  arabicText: string
  /** Text of the currently selected translation (plain text, footnotes stripped). */
  translation: string
  /** Optional tafsir (DB fallback rows may carry one). */
  tafsir?: string
  /** Recitation URL for the selected reciter, when available. */
  audioUrl?: string
  /** Madani mushaf page (1-604) this ayah sits on, when known. */
  page?: number
  /** Juz (1-30) this ayah belongs to, when known. */
  juz?: number
}
