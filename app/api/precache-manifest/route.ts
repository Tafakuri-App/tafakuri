import { createHash } from "node:crypto"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { quranJuzList } from "@/lib/quran-juz"

// Public text and detail pages are cached offline. Large media files remain
// on demand and are stored by the service worker after the user opens them.
export async function GET() {
  const supabase = await createClient()
  const [versionResult, surahResult, categoryResult, articleResult, mediaResult, channelResult] = await Promise.all([
    supabase.from("content_meta").select("version").eq("id", 1).single(),
    supabase.from("surahs").select("*").order("id"),
    supabase.from("categories").select("*").in("type", ["hadith", "dua", "adhkar"]).order("type").order("name"),
    supabase.from("articles").select("id, updated_at").order("id"),
    supabase.from("media_items").select("id, type, updated_at").eq("is_available", true).order("id"),
    supabase.from("youtube_channels").select("id, updated_at, sort_order").eq("is_available", true).order("sort_order").order("id"),
  ])

  const queryError = [surahResult, categoryResult, articleResult, mediaResult, channelResult].find((result) => result.error)
  if (queryError?.error) {
    return NextResponse.json({ error: "Imeshindikana kuandaa orodha ya maudhui ya offline" }, { status: 500 })
  }

  const surahs = surahResult.data ?? []
  const categories = categoryResult.data ?? []
  const articles = articleResult.data ?? []
  const media = mediaResult.data ?? []
  const channels = channelResult.data ?? []
  const urls = new Set<string>([
    "/",
    "/quran",
    "/hadith",
    "/dua",
    "/adhkar",
    "/articles",
    "/vitabu",
    "/sauti",
    "/video",
    "/search",
    "/profile",
    "/about",
    "/contact",
    "/faq",
    "/privacy",
    "/terms",
  ])

  for (const surah of surahs) urls.add(`/quran/${surah.id}`)
  for (const juz of quranJuzList) urls.add(`/quran/juz/${juz.number}`)
  for (const category of categories) urls.add(`/${category.type}/${encodeURIComponent(category.name)}`)
  for (const article of articles) urls.add(`/articles/${article.id}`)
  for (const item of media) {
    const route = item.type === "book" ? "/vitabu" : item.type === "audio" ? "/sauti" : "/video"
    urls.add(`${route}/${item.id}`)
  }
  for (const channel of channels) urls.add(`/video/youtube/${channel.id}`)

  // Include update timestamps and row lists so adds, edits, and deletes
  // refresh the page cache without forcing a full core-content IDB sync.
  const fingerprint = JSON.stringify({
    coreVersion: versionResult.data?.version ?? 0,
    surahs,
    categories,
    articles,
    media,
    channels,
    urls: Array.from(urls).sort(),
  })
  const version = createHash("sha256").update(fingerprint).digest("hex").slice(0, 20)

  return NextResponse.json({ version, urls: Array.from(urls) })
}
