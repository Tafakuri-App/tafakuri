// Quran.com API v4 layer (https://api.quran.com/api/v4).
//
// Efficiency notes:
// - A chapter is served in per_page=50 pages; pages are fetched in parallel
//   and merged, then normalized down to exactly what the reader renders
//   (footnote markup and audio segments stripped) so payloads stay small.
// - Every upstream fetch uses `next: { revalidate: 24h }` (Next Data Cache),
//   plus a short in-memory memo so dev and repeated renders never re-merge.
// - Recitation audio streams straight from verses.quran.com (CDN); we only
//   store the relative URL.

import { DEFAULT_RECITER_ID, DEFAULT_TRANSLATION_ID } from "./catalog"
import type { ReaderVerse } from "./types"

const BASE = "https://api.quran.com/api/v4"
const AUDIO_BASE = "https://verses.quran.com"
const PER_PAGE = 50
const REVALIDATE_SECONDS = 86400
const MEMO_TTL_MS = 10 * 60_000

interface ApiVerse {
  verse_number: number
  verse_key: string
  text_uthmani?: string
  page_number?: number
  juz_number?: number
  audio?: { url: string } | null
  translations?: { resource_id: number; text: string }[]
}

interface ByChapterResponse {
  verses: ApiVerse[]
  pagination: { total_pages: number; total_records: number }
}

interface ByKeyResponse {
  verse: ApiVerse & { surah?: { id: number } }
}

/** Strips <sup foot_note=…>N</sup> footnote markers (present in e.g. Saheeh Intl). */
function plainTranslation(text: string): string {
  return text.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/g, "").replace(/\s+/g, " ").trim()
}

function normalize(v: ApiVerse, chapter: number, translationId: number, withAudio: boolean): ReaderVerse {
  const translation =
    v.translations?.find((t) => t.resource_id === translationId)?.text ??
    v.translations?.[0]?.text ??
    ""
  const relativeAudio = v.audio?.url
  return {
    id: v.verse_key || `${chapter}:${v.verse_number}`,
    surahNumber: chapter,
    verseNumber: v.verse_number,
    arabicText: v.text_uthmani ?? "",
    translation: plainTranslation(translation),
    ...(typeof v.page_number === "number" ? { page: v.page_number } : {}),
    ...(typeof v.juz_number === "number" ? { juz: v.juz_number } : {}),
    ...(withAudio && relativeAudio
      ? { audioUrl: `${AUDIO_BASE}/${relativeAudio.replace(/^\//, "")}` }
      : {}),
  }
}

export interface ChapterQuery {
  chapter: number
  translationId?: number
  reciterId?: number
}

const memo = new Map<string, { at: number; verses: ReaderVerse[] }>()

async function fetchPage(chapter: number, page: number, params: URLSearchParams): Promise<ByChapterResponse> {
  const url = `${BASE}/verses/by_chapter/${chapter}?${params.toString()}&page=${page}`
  const res = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS } })
  if (!res.ok) {
    throw new Error(`Quran API HTTP ${res.status} (chapter ${chapter}, page ${page})`)
  }
  return (await res.json()) as ByChapterResponse
}

/**
 * All verses of a chapter with the selected translation and reciter audio.
 * Throws on upstream failure — callers fall back to Supabase rows.
 */
export async function fetchChapterVerses(query: ChapterQuery): Promise<ReaderVerse[]> {
  const chapter = query.chapter
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > 114) {
    throw new Error(`Invalid chapter: ${chapter}`)
  }
  const translationId = query.translationId ?? DEFAULT_TRANSLATION_ID
  const reciterId = query.reciterId ?? DEFAULT_RECITER_ID
  const memoKey = `${chapter}:${translationId}:${reciterId}`
  const cached = memo.get(memoKey)
  if (cached && Date.now() - cached.at < MEMO_TTL_MS) return cached.verses

  const params = new URLSearchParams({
    fields: "text_uthmani,page_number,juz_number",
    translations: String(translationId),
    audio: String(reciterId),
    per_page: String(PER_PAGE),
  })

  // Page 1 reveals total_pages; remaining pages then fetch in parallel.
  const first = await fetchPage(chapter, 1, params)
  const remaining = await Promise.all(
    Array.from({ length: first.pagination.total_pages - 1 }, (_, i) => fetchPage(chapter, i + 2, params)),
  )
  const verses = [first, ...remaining]
    .flatMap((r) => r.verses)
    .sort((a, b) => a.verse_number - b.verse_number)
    .map((v) => normalize(v, chapter, translationId, true))

  memo.set(memoKey, { at: Date.now(), verses })
  return verses
}

/**
 * Single verses by "surah:verse" keys (profile bookmarks). Requests the
 * default Swahili translation and no audio — the list view only shows text.
 */export async function fetchVersesByKeys(keys: string[]): Promise<ReaderVerse[]> {
  const results = await Promise.all(
    keys.map(async (key) => {
      if (!/^\d{1,3}:\d{1,3}$/.test(key)) return null
      const url =
        `${BASE}/verses/by_key/${key}?fields=text_uthmani` +
        `&translations=${DEFAULT_TRANSLATION_ID}&per_page=1`
      try {
        const res = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS } })
        if (!res.ok) return null
        const json = (await res.json()) as ByKeyResponse
        const chapter = json.verse.surah?.id ?? Number(key.split(":")[0])
        return normalize(json.verse, chapter, DEFAULT_TRANSLATION_ID, false)
      } catch {
        return null
      }
    }),
  )
  return results.filter((v): v is ReaderVerse => v !== null)
}

/**
 * First ayah sitting on a Madani mushaf page (1-604) — used by the
 * /quran "Nenda kwenye ukurasa" jump to resolve a page number into the
 * surah + ayah the reader should open.
 */
export async function fetchPageStart(page: number): Promise<{ surahId: number; verseNumber: number } | null> {
  if (!Number.isInteger(page) || page < 1 || page > 604) return null
  const url = `${BASE}/verses/by_page/${page}?fields=chapter_id,verse_number`
  const res = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS } })
  if (!res.ok) throw new Error(`Quran API HTTP ${res.status} (page ${page})`)
  const json = (await res.json()) as { verses?: { chapter_id?: number; verse_key?: string; verse_number?: number }[] }
  const first = json.verses?.[0]
  if (!first) return null
  const surahId = first.chapter_id ?? Number(first.verse_key?.split(":")[0])
  if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114 || typeof first.verse_number !== "number") {
    return null
  }
  return { surahId, verseNumber: first.verse_number }
}
