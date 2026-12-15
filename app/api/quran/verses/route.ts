import { NextResponse } from "next/server"
import { fetchChapterVerses, fetchPageStart, fetchVersesByKeys } from "@/lib/quran/api"
import { DEFAULT_RECITER_ID, DEFAULT_TRANSLATION_ID, RECITERS, TRANSLATIONS } from "@/lib/quran/catalog"

// Reader data endpoint used by the client when the user switches translation
// or reciter (SSR already renders the defaults). Responses are normalized
// ReaderVerse lists; upstream fetches are cached by the Next Data Cache and
// this route sets long-lived headers so the service worker can replay them
// offline (see public/sw.js — network-first for /api/quran/).

const CACHE_HEADER = "public, s-maxage=86400, stale-while-revalidate=604800"

function knownTranslation(id: number): boolean {
  return TRANSLATIONS.some((t) => t.id === id)
}

function knownReciter(id: number): boolean {
  return RECITERS.some((r) => r.id === id)
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)

  // ?keys=2:255,1:5 — single verses by key (profile bookmarks).
  const keysParam = searchParams.get("keys")
  if (keysParam) {
    const keys = keysParam.split(",").map((k) => k.trim()).filter(Boolean).slice(0, 50)
    if (keys.length === 0 || keys.some((k) => !/^\d{1,3}:\d{1,3}$/.test(k))) {
      return NextResponse.json({ error: "Kitufe cha aya si sahihi" }, { status: 400 })
    }
    try {
      const verses = await fetchVersesByKeys(keys)
      return NextResponse.json({ verses }, { headers: { "Cache-Control": CACHE_HEADER } })
    } catch {
      return NextResponse.json({ error: "Imeshindikana kupata aya" }, { status: 502 })
    }
  }

  // ?page=60 — resolve a mushaf page (1-604) to its first ayah so the
  // /quran Mus'haf tab can jump straight into the reader.
  if (searchParams.has("page")) {
    const pageParam = Number(searchParams.get("page"))
    if (!Number.isInteger(pageParam) || pageParam < 1 || pageParam > 604) {
      return NextResponse.json({ error: "Namba ya ukurasa si sahihi" }, { status: 400 })
    }
    try {
      const start = await fetchPageStart(pageParam)
      if (!start) {
        return NextResponse.json({ error: "Ukurasa huu haupatikani" }, { status: 404 })
      }
      return NextResponse.json(start, { headers: { "Cache-Control": CACHE_HEADER } })
    } catch {
      return NextResponse.json({ error: "Imeshindikana kupata ukurasa" }, { status: 502 })
    }
  }

  const chapter = Number(searchParams.get("chapter"))
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > 114) {
    return NextResponse.json({ error: "Namba ya sura si sahihi" }, { status: 400 })
  }

  const translationParam = Number(searchParams.get("translation"))
  const translationId = Number.isInteger(translationParam) && knownTranslation(translationParam)
    ? translationParam
    : DEFAULT_TRANSLATION_ID

  const audioParam = Number(searchParams.get("audio"))
  const reciterId = Number.isInteger(audioParam) && knownReciter(audioParam)
    ? audioParam
    : DEFAULT_RECITER_ID

  try {
    const verses = await fetchChapterVerses({ chapter, translationId, reciterId })
    return NextResponse.json({ verses }, { headers: { "Cache-Control": CACHE_HEADER } })
  } catch {
    return NextResponse.json({ error: "Imeshindikana kupata aya za sura hii" }, { status: 502 })
  }
}
