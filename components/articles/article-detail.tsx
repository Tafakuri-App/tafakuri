"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import Link from "next/link"
import Image from "next/image"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CategoryBadges } from "@/components/ui/category-badges"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Calendar,
  Clock,
  Copy,
  Download,
  FileText,
  Share2,
  User,
} from "lucide-react"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useReadingProgress } from "@/hooks/use-reading-progress"
import { useToast } from "@/hooks/use-toast"
import { copyToClipboard, shareContent } from "@/lib/utils/share"
import type { Article, Book } from "@/lib/types"

interface ArticleNavItem {
  id: string
  title: string
}

interface ArticleDetailProps {
  article: Article
  prevArticle: ArticleNavItem | null
  nextArticle: ArticleNavItem | null
  recommendedBooks: Book[]
  recentArticles?: Article[]
}

const WORDS_PER_MINUTE = 200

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

function readMinutes(content: string) {
  return Math.max(1, Math.ceil(content.trim().split(/\s+/).length / WORDS_PER_MINUTE))
}

function swDate(date: string) {
  return new Date(date).toLocaleDateString("sw-TZ", { day: "numeric", month: "short" })
}

export function ArticleDetail({ article, prevArticle, nextArticle, recommendedBooks, recentArticles = [] }: ArticleDetailProps) {
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { progress: savedProgress, loaded: progressLoaded, saveProgress } = useReadingProgress("article", article.id)
  const { toast } = useToast()
  const [progress, setProgress] = useState(0)
  const [downloading, setDownloading] = useState(false)
  const articleRef = useRef<HTMLDivElement>(null)
  const restoredRef = useRef(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const bookmarked = isBookmarked("article", article.id)
  const wordCount = article.content.trim().split(/\s+/).filter(Boolean).length
  const readingMinutes = Math.max(1, Math.round(wordCount / WORDS_PER_MINUTE))

  // Restore the saved scroll position once on load
  useEffect(() => {
    if (!progressLoaded || restoredRef.current) return
    restoredRef.current = true
    const el = articleRef.current
    if (savedProgress && savedProgress.progressPercent > 0 && savedProgress.progressPercent < 100 && el) {
      const total = el.getBoundingClientRect().height - window.innerHeight
      if (total > 0) {
        window.scrollTo({ top: (savedProgress.progressPercent / 100) * total + el.getBoundingClientRect().top + window.scrollY })
      }
    }
  }, [progressLoaded, savedProgress])

  useEffect(() => {
    const handleScroll = () => {
      const el = articleRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = rect.height - window.innerHeight
      const pct = total <= 0 ? 100 : Math.min(100, Math.max(0, (-rect.top / total) * 100))
      setProgress(pct)

      if (!progressLoaded) return
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        saveProgress({ progressPercent: Math.round(pct) })
      }, 1500)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", handleScroll)
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [progressLoaded, saveProgress])

  const handleBookmark = async () => {
    const wasBookmarked = bookmarked
    const ok = await toggleBookmark("article", article.id)
    if (!ok) return
    toast(
      wasBookmarked
        ? { title: "Alama imeondolewa", description: "Makala imeondolewa kwenye alama zako" }
        : { title: "Imehifadhiwa", description: "Makala imehifadhiwa kwenye alama zako" },
    )
  }

  const handleCopy = async () => {
    const text = `${article.title}\n\n${article.content}\n\nMwandishi: ${article.author}\nKategoria: ${article.categories.join(", ")}`
    const ok = await copyToClipboard(text)
    toast({ title: ok ? "Imenakiliwa" : "Kunakili kumeshindikana", variant: ok ? "default" : "destructive" })
  }

  const handleShare = async () => {
    const shared = await shareContent(article.title, `${article.title}\n\n${article.content.substring(0, 200)}...`)
    if (!shared) toast({ title: "Kushiriki hakuwezekani", description: "Nakili maandishi badala yake" })
  }

  const handleDownloadPdf = async () => {
    setDownloading(true)
    try {
      const { jsPDF } = await import("jspdf")
      const doc = new jsPDF({ unit: "pt", format: "a4" })
      const pageWidth = doc.internal.pageSize.getWidth()
      const pageHeight = doc.internal.pageSize.getHeight()
      const margin = 50
      const footerHeight = 40
      let y = margin

      // Header with logo + brand
      try {
        const logoData = await loadImageAsDataUrl("/tafakuri-ui-pack/assets/tafakuri-logo-icon-on-light.png")
        doc.addImage(logoData, "PNG", margin, y, 40, 40)
      } catch {
        // logo optional
      }
      doc.setFont("helvetica", "bold")
      doc.setFontSize(16)
      doc.text("Tafakuri", margin + 50, y + 25)
      y += 60

      doc.setFontSize(10)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(120)
      doc.text(article.categories.join(", ").toUpperCase(), margin, y)
      y += 22

      doc.setTextColor(20)
      doc.setFont("helvetica", "bold")
      doc.setFontSize(20)
      const titleLines = doc.splitTextToSize(article.title, pageWidth - margin * 2)
      for (const line of titleLines) {
        doc.text(line, margin, y)
        y += 26
      }
      y += 4

      doc.setFont("helvetica", "normal")
      doc.setFontSize(10)
      doc.setTextColor(120)
      const dateLabel = new Date(article.publishedDate).toLocaleDateString("sw-TZ", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
      doc.text(`${article.author}  •  ${dateLabel}`, margin, y)
      y += 24

      doc.setDrawColor(220)
      doc.line(margin, y, pageWidth - margin, y)
      y += 24

      doc.setTextColor(30)
      doc.setFontSize(12)
      const contentLines = doc.splitTextToSize(article.content, pageWidth - margin * 2)
      for (const line of contentLines) {
        if (y > pageHeight - footerHeight - margin) {
          doc.addPage()
          y = margin
        }
        doc.text(line, margin, y)
        y += 18
      }

      // Footer on every page
      const pageCount = doc.getNumberOfPages()
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i)
        doc.setDrawColor(220)
        doc.line(margin, pageHeight - footerHeight + 5, pageWidth - margin, pageHeight - footerHeight + 5)
        doc.setFontSize(9)
        doc.setTextColor(140)
        doc.text("Tafakuri — Maarifa ya Kiislamu kwa Kiswahili", margin, pageHeight - footerHeight + 22)
        doc.text(`Uk. ${i} / ${pageCount}`, pageWidth - margin, pageHeight - footerHeight + 22, { align: "right" })
      }

      doc.save(`${article.title.slice(0, 60).replace(/[^\w\s-]/g, "").trim() || "makala"}.pdf`)
      toast({ title: "Imepakuliwa", description: "Makala imepakuliwa kama PDF" })
    } catch {
      toast({ title: "Imeshindikana kupakua", variant: "destructive" })
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      {/* Reading progress bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-muted z-50">
        <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
      </div>

      <div className="container mx-auto py-6 px-4 max-w-4xl max-lg:px-0 max-lg:py-0">
        {/* Mobile dark header band with back link, title and meta (desktop keeps the in-card header) */}
        <header className={`star-pattern bg-[#052E27] px-4 pt-2 text-white lg:hidden ${article.imageUrl ? "pb-[74px]" : "pb-5"}`}>
          <div className="flex items-center justify-between">
            <Link href="/articles" className="tap inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-[#A9C9BF]">
              <ArrowLeft className="h-4 w-4" />
              Makala
            </Link>
            <button
              type="button"
              onClick={handleBookmark}
              aria-label={bookmarked ? "Ondoa alama" : "Weka alama"}
              className="grid min-h-10 min-w-10 place-items-center rounded-full bg-white/10 text-white transition-transform duration-150 touch-manipulation active:scale-90"
            >
              {bookmarked ? <BookmarkCheck className="h-5 w-5 fill-[#C8A04A] text-[#C8A04A]" /> : <Bookmark className="h-5 w-5" />}
            </button>
          </div>
          {article.categories.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {article.categories.slice(0, 3).map((item) => (
                <span key={item} className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#F3E7C6]">{item}</span>
              ))}
            </div>
          )}
          <h1 className="font-fraunces mt-1.5 text-[26px] font-bold leading-[1.25]">{article.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#A9C9BF]">
            <span className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" />{article.author}</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(article.publishedDate).toLocaleDateString("sw-TZ", { year: "numeric", month: "long", day: "numeric" })}
            </span>
            <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Dakika {readingMinutes} za kusoma</span>
          </div>
        </header>

        <Link href="/articles" className="max-lg:hidden">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Rudi kwenye Makala
          </Button>
        </Link>

        <article ref={articleRef}>
          {article.imageUrl && (
            <div className="relative z-10 aspect-video w-full overflow-hidden bg-muted max-lg:hidden lg:mb-6 lg:rounded-lg">
              <img
                src={article.imageUrl || "/placeholder.svg"}
                alt={article.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="max-lg:px-4">
            <Card className={`max-lg:overflow-hidden max-lg:rounded-[22px] max-lg:border-0 max-lg:py-0 max-lg:gap-0 max-lg:shadow-[0_14px_30px_rgba(5,46,39,0.18)] ${article.imageUrl ? "max-lg:relative max-lg:z-10 max-lg:-mt-[56px]" : "max-lg:mt-3"}`}>
              {/* On mobile the image is the top of the same card (overlapping the dark header); desktop keeps its standalone image above the card */}
              {article.imageUrl && (
                <div className="aspect-video w-full overflow-hidden bg-muted lg:hidden">
                  <img
                    src={article.imageUrl || "/placeholder.svg"}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <CardHeader className="max-lg:hidden">
                <div className="flex items-start justify-between gap-2">
                  <CategoryBadges categories={article.categories} className="mb-4" />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleBookmark}
                    aria-label={bookmarked ? "Ondoa alama" : "Weka alama"}
                    className="-mt-1 flex-shrink-0"
                  >
                    {bookmarked ? <BookmarkCheck className="h-5 w-5 text-primary" /> : <Bookmark className="h-5 w-5" />}
                  </Button>
                </div>
                <CardTitle className="text-4xl mb-4 text-balance">{article.title}</CardTitle>
                <CardDescription className="flex items-center gap-4 text-base flex-wrap">
                  <div className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    <span>{article.author}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {new Date(article.publishedDate).toLocaleDateString("sw-TZ", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>Dakika {readingMinutes} za kusoma</span>
                  </div>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 max-lg:p-4">
                <div className="prose prose-lg max-w-none">
                  {article.content.split(/\n+/).filter((para) => para.trim()).map((para, index) => (
                    <p key={index} className="text-foreground leading-relaxed max-lg:text-[15px] max-lg:leading-[1.85]">{para}</p>
                  ))}
                </div>

                {/* Actions — icon-only on small screens, with a press "shrink" feel */}
                <div className="flex items-center gap-2 pt-2 border-t flex-wrap">
                  <Button variant="outline" size="sm" onClick={handleCopy} aria-label="Nakili makala" className="bg-transparent touch-manipulation active:scale-90 max-lg:h-10 max-lg:w-10 max-lg:p-0 max-lg:justify-center max-lg:rounded-full">
                    <Copy className="mr-2 h-4 w-4 max-lg:mr-0" />
                    <span className="max-lg:hidden">Nakili</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleShare} aria-label="Shiriki makala" className="bg-transparent touch-manipulation active:scale-90 max-lg:h-10 max-lg:w-10 max-lg:p-0 max-lg:justify-center max-lg:rounded-full">
                    <Share2 className="mr-2 h-4 w-4 max-lg:mr-0" />
                    <span className="max-lg:hidden">Shiriki</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownloadPdf} disabled={downloading} aria-label={downloading ? "Inapakua PDF" : "Pakua PDF"} className="bg-transparent touch-manipulation active:scale-90 max-lg:h-10 max-lg:w-10 max-lg:p-0 max-lg:justify-center max-lg:rounded-full">
                    <Download className="mr-2 h-4 w-4 max-lg:mr-0" />
                    <span className="max-lg:hidden">{downloading ? "Inapakua..." : "Pakua PDF"}</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </article>

        {/* Prev / Next navigation */}
        {(prevArticle || nextArticle) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:gap-3 mt-6 max-lg:px-4">
            {prevArticle ? (
              <Link href={`/articles/${prevArticle.id}`} className="tap group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-border bg-white p-3.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span aria-hidden="true" className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full bg-[#C8A04A]" />
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F1F4EE] text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                  <ArrowLeft className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Makala Iliyotangulia</span>
                  <span className="mt-0.5 line-clamp-1 block text-[14px] font-bold leading-snug">{prevArticle.title}</span>
                </span>
              </Link>
            ) : (
              <div />
            )}
            {nextArticle && (
              <Link href={`/articles/${nextArticle.id}`} className="tap group relative flex items-center justify-end gap-3 overflow-hidden rounded-2xl border border-border bg-white p-3.5 text-right hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span aria-hidden="true" className="absolute right-0 top-4 bottom-4 w-1 rounded-l-full bg-[#C8A04A]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Makala Inayofuata</span>
                  <span className="mt-0.5 line-clamp-1 block text-[14px] font-bold leading-snug">{nextArticle.title}</span>
                </span>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F1F4EE] text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            )}
          </div>
        )}

        {/* Read-more articles — pick and read after finishing (mockup 09 rows) */}
        {recentArticles.length > 0 && (
          <section className="mt-8 max-lg:px-4" aria-label="Makala za hivi karibuni">
            <h2 className="font-fraunces mb-3 text-[21px] font-bold">Soma zaidi</h2>
            <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
              {recentArticles.map((item, index) => (
                <article key={item.id} className="flex gap-3 rounded-2xl border border-border bg-white p-2.5">
                  <Link href={`/articles/${item.id}`} style={rowGradientStyle(index)} className="tap relative grid h-[88px] w-[88px] shrink-0 place-items-center thumb-pattern rounded-xl p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {item.imageUrl ? <Image src={item.imageUrl} alt="" fill sizes="88px" unoptimized className="object-cover rounded-xl" /> : <FileText aria-hidden="true" className="h-7 w-7 text-white/80" />}
                    {item.categories[0] && <span className="relative max-w-full truncate rounded-full bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-primary">{item.categories[0]}</span>}
                  </Link>
                  <div className="min-w-0 flex-1 py-0.5">
                    <Link href={`/articles/${item.id}`} className="tap line-clamp-2 text-[14px] font-bold leading-[1.35]">{item.title}</Link>
                    <p className="mt-[3px] line-clamp-2 text-[12px] leading-[1.4] text-muted-foreground">{item.content}</p>
                    <span className="mt-[5px] block text-[11px] text-muted-foreground">Dakika {readMinutes(item.content)} · {swDate(item.publishedDate)}</span>
                  </div>
                </article>
              ))}
              <Link href="/articles" className="tap inline-flex items-center gap-1.5 self-start text-[12.5px] font-bold text-primary lg:col-span-2">
                Angalia makala zote
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        )}

        {/* Recommended books */}
        {recommendedBooks.length > 0 && (
          <div className="mt-8 max-lg:px-4">
            <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              Vitabu Vinavyopendekezwa
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {recommendedBooks.map((book) => (
                <Link key={book.id} href={`/vitabu/${book.id}`}>
                  <Card className="tap h-full hover:border-primary/40 hover:shadow-md max-lg:rounded-2xl">
                    <CardContent className="p-4 flex gap-3">
                      <div className="w-14 h-20 rounded bg-muted flex-shrink-0 overflow-hidden flex items-center justify-center">
                        {book.coverUrl ? (
                          <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                        ) : (
                          <BookOpen className="h-6 w-6 text-muted-foreground/40" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold line-clamp-2">{book.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">{book.author}</p>
                        <CategoryBadges categories={book.categories} variant="outline" className="mt-2" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

function loadImageAsDataUrl(src: string): Promise<string> {
  return fetch(src)
    .then((res) => res.blob())
    .then(
      (blob) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = reject
          reader.readAsDataURL(blob)
        }),
    )
}
