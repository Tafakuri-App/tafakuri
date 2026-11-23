import Link from "next/link"
import Image from "next/image"
import type { CSSProperties, ReactNode } from "react"
import { createClient } from "@/lib/supabase/server"
import { mapArticle, mapDua, mapHadith, mapQuranVerse } from "@/lib/mappers"
import { DuaCard } from "@/components/dua/dua-card"
import { ArticleCard } from "@/components/articles/article-card"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CategoryBadges } from "@/components/ui/category-badges"
import { Button } from "@/components/ui/button"
import { MobileSearchField } from "@/components/ui/mobile-search-field"
import { MobileSearchHeader } from "@/components/ui/mobile-search-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BookOpen, FileText, HandHeart, Library, Scroll, Search, BookOpenCheck, Headphones, Video } from "lucide-react"

interface Props {
  searchParams: Promise<{ q?: string; tab?: string }>
}

const mediaTypeIcon = { book: BookOpenCheck, audio: Headphones, video: Video } as const
const mediaTypeLabel = { book: "Kitabu", audio: "Sauti", video: "Video" } as const

const TAB_KEYS = ["all", "quran", "hadith", "dua", "articles", "media"] as const
type TabKey = (typeof TAB_KEYS)[number]

const SUGGESTIONS = ["Sala", "Sabari", "Tawakkuli", "Sadaka", "Imani", "Ramadhani"]

/** Varied thumb gradients for the article rows (mockup 09 palette). */
const ROW_GRADIENTS: Array<[string, string]> = [
  ["#D8B25C", "#8E6B1E"],
  ["#1E4E7A", "#12304F"],
  ["#8E3A4E", "#5A1F2E"],
  ["#1D7A7A", "#0E4A4A"],
]

function rowGradientStyle(index: number): CSSProperties {
  const [from, to] = ROW_GRADIENTS[index % ROW_GRADIENTS.length]
  return { "--thumb-from": from, "--thumb-to": to } as CSSProperties
}

function readMinutes(content: string) {
  return Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200))
}

function swDate(date: string) {
  return new Date(date).toLocaleDateString("sw-TZ", { day: "numeric", month: "short" })
}

export default async function SearchPage({ searchParams }: Props) {
  const { q, tab } = await searchParams
  const query = (q ?? "").trim()
  const activeTab: TabKey = TAB_KEYS.includes(tab as TabKey) ? (tab as TabKey) : "all"

  let verses: ReturnType<typeof mapQuranVerse>[] = []
  let hadiths: ReturnType<typeof mapHadith>[] = []
  let duas: ReturnType<typeof mapDua>[] = []
  let articles: ReturnType<typeof mapArticle>[] = []
  let media: { id: string; type: "book" | "audio" | "video"; title: string; author: string | null; categories: string[]; cover_url: string | null }[] = []
  const surahNames = new Map<string, string>()

  if (query) {
    const supabase = await createClient()
    const [versesRes, hadithsRes, duasRes, articlesRes, mediaRes] = await Promise.all([
      supabase.rpc("search_quran_verses", { query, max_results: 20 }),
      supabase.rpc("search_hadiths", { query, max_results: 20 }),
      supabase.rpc("search_duas", { query, max_results: 20 }),
      supabase.rpc("search_articles", { query, max_results: 20 }),
      supabase.rpc("search_media_items", { query, max_results: 20 }),
    ])

    verses = (versesRes.data ?? []).map(mapQuranVerse)
    hadiths = (hadithsRes.data ?? []).map(mapHadith)
    duas = (duasRes.data ?? []).map(mapDua)
    articles = (articlesRes.data ?? []).map(mapArticle)
    media = mediaRes.data ?? []

    if (verses.length > 0) {
      const surahNumbers = Array.from(new Set(verses.map((v) => v.surahNumber)))
      const { data: surahRows } = await supabase.from("surahs").select("id, name").in("id", surahNumbers)
      const names = new Map((surahRows ?? []).map((s) => [s.id, s.name]))
      verses.forEach((v) => {
        surahNames.set(v.id, names.get(v.surahNumber) ?? `Surah ${v.surahNumber}`)
      })
    }
  }

  const totalResults = verses.length + hadiths.length + duas.length + articles.length + media.length

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: "all", label: "Zote", count: totalResults },
    { key: "quran", label: "Qur'ani", count: verses.length },
    { key: "hadith", label: "Hadith", count: hadiths.length },
    { key: "dua", label: "Dua", count: duas.length },
    { key: "articles", label: "Makala", count: articles.length },
    { key: "media", label: "Maktaba", count: media.length },
  ]

  /** Desktop result list per tab (original cards, unchanged). */
  const desktopList = (key: TabKey): ReactNode => {
    switch (key) {
      case "quran":
        return verses.length === 0 ? <EmptyState text="Hakuna aya zilizopatikana." /> : verses.map((verse) => <VerseResultCard key={verse.id} verse={verse} surahName={surahNames.get(verse.id)} />)
      case "hadith":
        return hadiths.length === 0 ? <EmptyState text="Hakuna hadithi zilizopatikana." /> : hadiths.map((hadith) => <HadithResultCard key={hadith.id} hadith={hadith} />)
      case "dua":
        return duas.length === 0 ? <EmptyState text="Hakuna dua zilizopatikana." /> : duas.map((dua) => <DuaCard key={dua.id} dua={dua} />)
      case "articles":
        return articles.length === 0 ? <EmptyState text="Hakuna makala zilizopatikana." /> : articles.map((article) => <ArticleCard key={article.id} article={article} />)
      case "media":
        return media.length === 0 ? <EmptyState text="Hakuna vitu vya maktaba vilivyopatikana." /> : media.map((item) => <MediaResultCard key={item.id} item={item} />)
      default:
        return (
          <>
            {verses.map((verse) => <VerseResultCard key={verse.id} verse={verse} surahName={surahNames.get(verse.id)} />)}
            {hadiths.map((hadith) => <HadithResultCard key={hadith.id} hadith={hadith} />)}
            {duas.map((dua) => <DuaCard key={dua.id} dua={dua} />)}
            {articles.map((article) => <ArticleCard key={article.id} article={article} />)}
            {media.map((item) => <MediaResultCard key={item.id} item={item} />)}
          </>
        )
    }
  }

  /** Mobile result list per tab (mockup-style rows). */
  const mobileList = (key: TabKey): ReactNode => {
    switch (key) {
      case "quran":
        return verses.length === 0 ? <MobileEmpty text="Hakuna aya zilizopatikana." /> : verses.map((verse) => <MobileVerseRow key={verse.id} verse={verse} surahName={surahNames.get(verse.id)} />)
      case "hadith":
        return hadiths.length === 0 ? <MobileEmpty text="Hakuna hadithi zilizopatikana." /> : hadiths.map((hadith) => <MobileHadithRow key={hadith.id} hadith={hadith} />)
      case "dua":
        return duas.length === 0 ? <MobileEmpty text="Hakuna dua zilizopatikana." /> : duas.map((dua) => <MobileDuaRow key={dua.id} dua={dua} />)
      case "articles":
        return articles.length === 0 ? <MobileEmpty text="Hakuna makala zilizopatikana." /> : articles.map((article, index) => <MobileArticleRow key={article.id} article={article} index={index} />)
      case "media":
        return media.length === 0 ? <MobileEmpty text="Hakuna vitu vya maktaba vilivyopatikana." /> : media.map((item) => <MobileMediaRow key={item.id} item={item} />)
      default:
        return (
          <>
            {verses.map((verse) => <MobileVerseRow key={verse.id} verse={verse} surahName={surahNames.get(verse.id)} />)}
            {hadiths.map((hadith) => <MobileHadithRow key={hadith.id} hadith={hadith} />)}
            {duas.map((dua) => <MobileDuaRow key={dua.id} dua={dua} />)}
            {articles.map((article, index) => <MobileArticleRow key={article.id} article={article} index={index} />)}
            {media.map((item) => <MobileMediaRow key={item.id} item={item} />)}
          </>
        )
    }
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-6 max-lg:pt-0 max-lg:pb-10 max-lg:space-y-0 space-y-6">
      {/* Mobile: dark patterned header with the search field (mockup pattern) */}
      <form action="/search" method="GET" className="lg:hidden">
        <MobileSearchHeader
          title="Tafuta"
          description="Tafuta aya, hadithi, dua, makala na maktaba kwa pamoja"
          placeholder="Tafuta aya, hadith, dua, makala au vitabu..."
          label="Tafuta Qur'ani, Hadith, Dua, Makala au Vitabu"
          name="q"
          defaultValue={query}
        />
      </form>

      {/* Desktop: original heading + inline search */}
      <div className="hidden lg:block space-y-3">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Search className="h-5 w-5 text-primary" />
          Tafuta
        </h1>
        <form action="/search" method="GET" className="flex gap-2">
          <MobileSearchField
            name="q"
            defaultValue={query}
            placeholder="Tafuta aya, hadith, dua, makala au vitabu..."
            label="Tafuta Qur'ani, Hadith, Dua, Makala au Vitabu"
            className="flex-1"
            landmark={false}
          />
          <Button type="submit">Tafuta</Button>
        </form>
      </div>

      {!query ? (
        <div className="max-lg:px-4 max-lg:mt-5">
          <p className="text-sm text-muted-foreground">Andika neno la kutafuta ili kuona matokeo.</p>
          <div className="mt-3 flex flex-wrap gap-2" aria-label="Mapendekezo ya kutafuta">
            {SUGGESTIONS.map((s) => (
              <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="tap inline-flex min-h-10 items-center rounded-full border border-[var(--m-line)] bg-[var(--m-surface)] px-3.5 text-[12.5px] font-semibold text-foreground">
                {s}
              </Link>
            ))}
          </div>
        </div>
      ) : totalResults === 0 ? (
        <>
          {/* Mobile: soft empty card */}
          <p className="mt-3 rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] px-4 py-6 text-center text-[13px] text-muted-foreground lg:hidden">
            Hakuna matokeo yaliyopatikana kwa &quot;{query}&quot;.
          </p>
          {/* Desktop: original empty card */}
          <Card className="hidden lg:block">
            <CardHeader>
              <CardDescription>Hakuna matokeo yaliyopatikana kwa &quot;{query}&quot;.</CardDescription>
            </CardHeader>
          </Card>
        </>
      ) : (
        <>
          {/* Mobile: scrollable filter chips + mockup rows (tab in URL) */}
          <div className="lg:hidden">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Chuja matokeo kwa aina">
              {tabs.map((t) => (
                <Link
                  key={t.key}
                  href={`/search?q=${encodeURIComponent(query)}&tab=${t.key}`}
                  aria-current={activeTab === t.key ? "true" : undefined}
                  className={`tap inline-flex min-h-10 shrink-0 items-center rounded-full border px-3.5 text-[12.5px] font-semibold ${activeTab === t.key ? "border-[#0B5D4B] bg-[#0B5D4B] text-white" : "border-[var(--m-line)] bg-[var(--m-surface)] text-foreground"}`}
                >
                  {t.label} ({t.count})
                </Link>
              ))}
            </div>
            <div className="mt-3 space-y-2.5">{mobileList(activeTab)}</div>
          </div>

          {/* Desktop: original tabs (unchanged) */}
          <Tabs defaultValue="all" className="hidden lg:block w-full">
            <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6">
              <TabsTrigger value="all">Zote ({totalResults})</TabsTrigger>
              <TabsTrigger value="quran" className="gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Qur&apos;ani</span> ({verses.length})
              </TabsTrigger>
              <TabsTrigger value="hadith" className="gap-1.5">
                <Scroll className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Hadith</span> ({hadiths.length})
              </TabsTrigger>
              <TabsTrigger value="dua" className="gap-1.5">
                <HandHeart className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dua</span> ({duas.length})
              </TabsTrigger>
              <TabsTrigger value="articles" className="gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Makala</span> ({articles.length})
              </TabsTrigger>
              <TabsTrigger value="media" className="gap-1.5">
                <Library className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Maktaba</span> ({media.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4 mt-6">
              {desktopList("all")}
            </TabsContent>

            <TabsContent value="quran" className="space-y-4 mt-6">
              {desktopList("quran")}
            </TabsContent>

            <TabsContent value="hadith" className="space-y-4 mt-6">
              {desktopList("hadith")}
            </TabsContent>

            <TabsContent value="dua" className="space-y-4 mt-6">
              {desktopList("dua")}
            </TabsContent>

            <TabsContent value="articles" className="space-y-4 mt-6">
              {desktopList("articles")}
            </TabsContent>

            <TabsContent value="media" className="space-y-4 mt-6">
              {desktopList("media")}
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{text}</CardDescription>
      </CardHeader>
    </Card>
  )
}

function MobileEmpty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] px-4 py-6 text-center text-[13px] text-muted-foreground">{text}</p>
}

/* ---------------- Mobile mockup-style result rows ---------------- */

function MobileVerseRow({ verse, surahName }: { verse: ReturnType<typeof mapQuranVerse>; surahName?: string }) {
  return (
    <Link href={`/quran/${verse.surahNumber}#aya-${verse.verseNumber}`} className="tap block rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] p-3.5 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className="inline-flex max-w-full truncate rounded-full bg-[var(--m-chokaa)] px-2.5 py-1 text-[10.5px] font-bold text-primary">
        {surahName ?? `Surah ${verse.surahNumber}`} · {verse.surahNumber}:{verse.verseNumber}
      </span>
      <p className="arabic-text mt-2 text-right leading-loose text-foreground">{verse.arabicText}</p>
      <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-[1.55] text-muted-foreground">{verse.swahiliTranslation}</p>
    </Link>
  )
}

function MobileHadithRow({ hadith }: { hadith: ReturnType<typeof mapHadith> }) {
  return (
    <Link href="/hadith" className="tap relative block overflow-hidden rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] p-3.5 pl-[18px] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span aria-hidden="true" className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full bg-[#C8A04A]" />
      {hadith.categories[0] && (
        <span className="inline-flex max-w-full truncate rounded-full bg-[var(--m-chokaa)] px-2.5 py-1 text-[10.5px] font-bold text-primary">{hadith.categories[0]}</span>
      )}
      <p className="mt-1.5 line-clamp-3 text-[13px] leading-[1.6] text-foreground/90">{hadith.swahiliTranslation}</p>
      <span className="mt-1.5 block text-[11px] text-muted-foreground">{hadith.narrator} · {hadith.source}</span>
    </Link>
  )
}

function MobileDuaRow({ dua }: { dua: ReturnType<typeof mapDua> }) {
  return (
    <Link href="/dua" className="tap relative block overflow-hidden rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] p-3.5 pl-[18px] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span aria-hidden="true" className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full bg-[#C8A04A]" />
      <p className="arabic-text text-right leading-loose text-foreground">{dua.arabicText}</p>
      <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-[1.55] text-muted-foreground">{dua.swahiliTranslation}</p>
      {dua.occasion && <span className="mt-1.5 block text-[11px] text-muted-foreground">Tukio: {dua.occasion}</span>}
    </Link>
  )
}

function MobileArticleRow({ article, index }: { article: ReturnType<typeof mapArticle>; index: number }) {
  return (
    <article className="flex gap-3 rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] p-2.5">
      <Link href={`/articles/${article.id}`} style={rowGradientStyle(index)} className="tap relative grid h-[88px] w-[88px] shrink-0 place-items-center thumb-pattern rounded-xl p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {article.imageUrl ? <Image src={article.imageUrl} alt="" fill sizes="88px" unoptimized className="object-cover rounded-xl" /> : <FileText aria-hidden="true" className="h-7 w-7 text-white/80" />}
        {article.categories[0] && <span className="relative max-w-full truncate rounded-full bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-primary">{article.categories[0]}</span>}
      </Link>
      <div className="min-w-0 flex-1 py-0.5">
        <Link href={`/articles/${article.id}`} className="tap line-clamp-2 text-[14px] font-bold leading-[1.35]">{article.title}</Link>
        <span className="mt-1 block text-[11px] text-muted-foreground">Dakika {readMinutes(article.content)} · {swDate(article.publishedDate)}</span>
      </div>
    </article>
  )
}

function MobileMediaRow({ item }: { item: { id: string; type: "book" | "audio" | "video"; title: string; author: string | null } }) {
  const Icon = mediaTypeIcon[item.type]
  const basePath = item.type === "book" ? "/vitabu" : item.type === "audio" ? "/sauti" : "/video"
  return (
    <Link href={`${basePath}/${item.id}`} className="tap flex items-center gap-3 rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] p-3 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--m-chokaa)] text-primary">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-bold">{item.title}</span>
        {item.author && <span className="block truncate text-[11.5px] text-muted-foreground">{item.author}</span>}
      </span>
      <span className="shrink-0 rounded-full border border-[var(--m-line)] px-2.5 py-1 text-[10.5px] font-bold text-muted-foreground">{mediaTypeLabel[item.type]}</span>
    </Link>
  )
}

/* ---------------- Desktop result cards (unchanged) ---------------- */

function VerseResultCard({ verse, surahName }: { verse: ReturnType<typeof mapQuranVerse>; surahName?: string }) {
  return (
    <Link href={`/quran/${verse.surahNumber}#aya-${verse.verseNumber}`}>
      <Card className="hover:border-primary/30 transition-colors">
        <CardContent className="p-4 space-y-2">
          <Badge variant="secondary">
            {surahName ?? `Surah ${verse.surahNumber}`} ({verse.surahNumber}:{verse.verseNumber})
          </Badge>
          <p className="arabic-text text-foreground leading-loose text-right">{verse.arabicText}</p>
          <p className="text-sm text-muted-foreground line-clamp-2">{verse.swahiliTranslation}</p>
        </CardContent>
      </Card>
    </Link>
  )
}

function HadithResultCard({ hadith }: { hadith: ReturnType<typeof mapHadith> }) {
  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <CategoryBadges categories={hadith.categories} />
        <p className="text-sm text-muted-foreground line-clamp-3">{hadith.swahiliTranslation}</p>
        <p className="text-xs text-muted-foreground">
          {hadith.narrator} - {hadith.source}
        </p>
      </CardContent>
    </Card>
  )
}

function MediaResultCard({ item }: { item: { id: string; type: "book" | "audio" | "video"; title: string; author: string | null; categories: string[] } }) {
  const Icon = mediaTypeIcon[item.type]
  const content = (
    <Card className="hover:border-primary/30 transition-colors">
      <CardContent className="p-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted flex-shrink-0">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium leading-tight truncate">{item.title}</p>
          {item.author && <p className="text-xs text-muted-foreground truncate">{item.author}</p>}
        </div>
        <Badge variant="outline" className="text-xs flex-shrink-0">{mediaTypeLabel[item.type]}</Badge>
      </CardContent>
    </Card>
  )

  const basePath = item.type === "book" ? "/vitabu" : item.type === "audio" ? "/sauti" : "/video"
  return <Link href={`${basePath}/${item.id}`}>{content}</Link>
}
