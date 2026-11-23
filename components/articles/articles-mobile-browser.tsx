"use client"

import { useMemo, useState, type CSSProperties } from "react"
import Link from "next/link"
import Image from "next/image"
import { Bookmark, BookmarkCheck, FileText } from "lucide-react"
import { MobileSearchHeader } from "@/components/ui/mobile-search-header"
import type { Article } from "@/lib/types"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"

function readMinutes(content: string) {
  return Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200))
}

function swDate(date: string) {
  return new Date(date).toLocaleDateString("sw-TZ", { day: "numeric", month: "short" })
}

/** Varied thumb gradients for the recent-article rows (mockup 09 palette). */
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

export function ArticlesMobileBrowser({ articles }: { articles: Article[] }) {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("Zote")
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { toast } = useToast()
  const categories = useMemo(() => [...new Set(articles.flatMap((article) => article.categories))].slice(0, 8), [articles])
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase()
    return articles.filter((article) => {
      const matchesCategory = category === "Zote" || article.categories.includes(category)
      const matchesQuery = !term || [article.title, article.content, article.author, ...article.categories].some((text) => text.toLocaleLowerCase().includes(term))
      return matchesCategory && matchesQuery
    })
  }, [articles, category, query])

  const toggleSave = async (article: Article) => {
    const wasSaved = isBookmarked("article", article.id)
    if (await toggleBookmark("article", article.id)) toast({ title: wasSaved ? "Alama imeondolewa" : "Makala imehifadhiwa" })
  }

  const featured = filtered[0]

  return (
    <div className="lg:hidden">
      <MobileSearchHeader
        title="Makala"
        description="Makala za Kiislamu kwa Kiswahili"
        value={query}
        onValueChange={setQuery}
        label="Tafuta makala"
        placeholder="Tafuta makala"
        overlap={Boolean(featured)}
      />

      {featured && (
        <div className="relative z-10 -mt-[56px]">
          <article className="overflow-hidden rounded-[22px] border border-border bg-[var(--m-surface)] shadow-[0_14px_30px_rgba(5,46,39,0.14)]">
            <Link href={`/articles/${featured.id}`} className="tap block outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
              <div className="relative h-[170px] thumb-pattern">
                {featured.imageUrl ? <Image src={featured.imageUrl} alt="" fill sizes="390px" unoptimized className="object-cover" /> : <FileText aria-hidden="true" className="absolute right-5 top-5 h-12 w-12 text-white/25" />}
                {featured.categories[0] && <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-primary">{featured.categories[0]}</span>}
              </div>
              <div className="px-4 pb-4 pt-3.5">
                <span className="font-fraunces block text-[20px] font-bold leading-[1.3]">{featured.title}</span>
                <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{featured.content}</p>
                <span className="mt-2 block text-[12px] text-muted-foreground">Dakika {readMinutes(featured.content)} za kusoma · {swDate(featured.publishedDate)}</span>
              </div>
            </Link>
          </article>
        </div>
      )}

      <div className={`-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${featured ? "mt-4" : "mt-3"}`} role="group" aria-label="Chuja makala kwa mada">
        {["Zote", ...categories].map((item) => (
          <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`tap min-h-10 shrink-0 select-none rounded-full border px-3.5 text-[12.5px] font-semibold ${category === item ? "border-primary bg-primary text-white" : "border-border bg-[var(--m-surface)] text-foreground"}`}>{item}</button>
        ))}
      </div>

      <section className="mt-4">
        <h2 className="font-fraunces mb-3 text-[21px] font-bold">Makala za hivi karibuni</h2>
        <div className="space-y-2.5">
          {filtered.slice(1).map((article, index) => {
            const saved = isBookmarked("article", article.id)
            return (
              <article key={article.id} className="flex gap-3 rounded-2xl border border-border bg-[var(--m-surface)] p-2.5">
                <Link href={`/articles/${article.id}`} style={rowGradientStyle(index)} className="tap relative grid h-[88px] w-[88px] shrink-0 place-items-center thumb-pattern rounded-xl p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {article.imageUrl ? <Image src={article.imageUrl} alt="" fill sizes="88px" unoptimized className="object-cover rounded-xl" /> : <FileText aria-hidden="true" className="h-7 w-7 text-white/80" />}
                  {article.categories[0] && <span className="relative max-w-full truncate rounded-full bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-primary">{article.categories[0]}</span>}
                </Link>
                <div className="min-w-0 flex-1 py-0.5">
                  <Link href={`/articles/${article.id}`} className="tap line-clamp-2 text-[14px] font-bold leading-[1.35]">{article.title}</Link>
                  <p className="mt-[3px] line-clamp-2 text-[12px] leading-[1.4] text-muted-foreground">{article.content}</p>
                  <span className="mt-[5px] block text-[11px] text-muted-foreground">Dakika {readMinutes(article.content)} · {swDate(article.publishedDate)}</span>
                </div>
                <button type="button" onClick={() => void toggleSave(article)} aria-label={saved ? "Ondoa makala kwenye alama" : "Hifadhi makala"} className="grid min-h-11 min-w-10 shrink-0 place-items-center self-start text-primary transition-transform duration-150 touch-manipulation active:scale-90">{saved ? <BookmarkCheck className="h-[18px] w-[18px] fill-primary" /> : <Bookmark className="h-[18px] w-[18px]" />}</button>
              </article>
            )
          })}
          {filtered.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Hakuna makala zilizopatikana.</p>}
        </div>
      </section>
    </div>
  )
}
