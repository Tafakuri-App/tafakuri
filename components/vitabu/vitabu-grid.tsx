"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { CategoryBadges } from "@/components/ui/category-badges"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MobileSearchHeader } from "@/components/ui/mobile-search-header"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Bookmark, BookmarkCheck, BookOpen, Download, Loader2, Search, Share2 } from "lucide-react"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { shareContent } from "@/lib/utils/share"
import { downloadFile } from "@/lib/utils/download"
import type { Book } from "@/lib/types"
import Image from "next/image"
import Link from "next/link"

const CATEGORIES = ["Zote", "Fiqh", "Tafsiri", "Hadith", "Historia", "Watoto", "Akida", "Siira"]

interface VitabuGridProps {
  books: Book[]
}

export function VitabuGrid({ books }: VitabuGridProps) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("Zote")
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { toast } = useToast()

  const filtered = useMemo(() => {
    return books.filter((b) => {
      const matchSearch =
        b.title.toLowerCase().includes(search.toLowerCase()) ||
        b.author.toLowerCase().includes(search.toLowerCase())
      const matchCat = category === "Zote" || b.categories.includes(category)
      return matchSearch && matchCat
    })
  }, [books, search, category])

  const handleBookmark = async (bookId: string) => {
    const wasBookmarked = isBookmarked("media", bookId)
    const ok = await toggleBookmark("media", bookId)
    if (!ok) return
    toast(wasBookmarked ? { title: "Alama imeondolewa" } : { title: "Imehifadhiwa", description: "Kitabu kimehifadhiwa kwenye alama zako" })
  }

  const handleShare = async (book: Book) => {
    await shareContent(book.title, `${book.title} na ${book.author}\n\n${book.description}`)
  }

  const handleDownload = async (book: Book) => {
    if (!book.fileUrl) return
    setDownloadingId(book.id)
    try {
      await downloadFile(book.fileUrl, book.title)
    } catch (error) {
      toast({
        title: "Imeshindikana kupakua",
        description: error instanceof Error ? error.message : "Tafadhali jaribu tena baadaye.",
        variant: "destructive",
      })
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <>
      <MobileSearchHeader
        title="Vitabu"
        description="Soma na pakua vitabu vya Kiislamu"
        value={search}
        onValueChange={setSearch}
        label="Tafuta kitabu au mwandishi"
        placeholder="Tafuta kitabu au mwandishi..."
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-lg:hidden">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tafuta kitabu au mwandishi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-48 max-lg:hidden">
            <SelectValue placeholder="Chagua aina" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden" role="group" aria-label="Chuja vitabu kwa aina">
        {CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
            className={`min-h-10 shrink-0 rounded-full border px-3.5 text-[12.5px] font-semibold ${category === item ? "border-primary bg-primary text-white" : "border-border bg-[var(--m-surface)] text-foreground"}`}
          >
            {item}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Vitabu {filtered.length} vinapatikana
      </p>

      {/* Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 max-lg:grid-cols-2 max-lg:gap-3">
        {filtered.map((book) => {
          const booked = isBookmarked("media", book.id)
          return (
            <Card key={book.id} className="overflow-hidden flex flex-col hover:shadow-md transition-shadow border-border/60 max-lg:rounded-[18px] max-lg:border-border max-lg:shadow-none">
              {/* Cover */}
              <div className="relative h-48 bg-muted overflow-hidden max-lg:h-[158px]">
                {book.coverUrl ? (
                  <Image
                    src={book.coverUrl}
                    alt={book.title}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className={`star-pattern flex h-full flex-col justify-end bg-gradient-to-br p-3.5 text-white ${book.categories.includes("Fiqh") ? "from-[#D8B25C] to-[#8E6B1E]" : book.categories.includes("Tafsiri") ? "from-[#1E4E7A] to-[#12304F]" : "from-[#0B5D4B] to-[#052E27]"}`}>
                    <BookOpen aria-hidden="true" className="mb-auto h-7 w-7 text-white/80" />
                    <span className="font-fraunces line-clamp-2 text-[16px] font-bold leading-tight">{book.title}</span>
                    <span className="mt-1 line-clamp-1 text-[10.5px] text-white/80">{book.author}</span>
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <CategoryBadges categories={book.categories} />
                </div>
              </div>

              <CardContent className="flex-1 space-y-2 p-4 max-lg:space-y-1.5 max-lg:p-3">
                <h3 className="font-bold text-base leading-tight line-clamp-2 max-lg:text-[13px]">{book.title}</h3>
                <p className="text-sm text-muted-foreground max-lg:text-[11px]">{book.author}</p>
                <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed max-lg:hidden">{book.description}</p>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0 text-xs text-muted-foreground pt-1 max-lg:text-[10.5px]">
                  {book.totalPages && <span>{book.totalPages} kurasa</span>}
                  {book.publishedYear && <span>•</span>}
                  {book.publishedYear && <span>{book.publishedYear}</span>}
                  <span>•</span>
                  <span>{book.downloadCount.toLocaleString()} pakuzi</span>
                </div>
              </CardContent>

              <CardFooter className="flex gap-2 p-3 pt-0 max-lg:gap-1.5 max-lg:px-3 max-lg:pb-3">
                <Link href={`/vitabu/${book.id}`} className="flex-1">
                  <Button size="sm" className="h-9 w-full gap-1.5 max-lg:h-9 max-lg:px-2 max-lg:text-xs">
                    <BookOpen className="h-3.5 w-3.5" />
                    Soma
                  </Button>
                </Link>
                <Button variant="outline" size="icon" aria-label={booked ? "Ondoa alama" : "Hifadhi kitabu"} className="h-9 w-9 max-lg:hidden" onClick={() => handleBookmark(book.id)}>
                  {booked ? <BookmarkCheck className="h-3.5 w-3.5 text-primary" /> : <Bookmark className="h-3.5 w-3.5" />}
                </Button>
                <Button variant="outline" size="icon" aria-label="Shiriki kitabu" className="h-9 w-9 max-lg:hidden" onClick={() => handleShare(book)}>
                  <Share2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 max-lg:h-9 max-lg:w-9"
                  title="Pakua kitabu"
                  disabled={downloadingId === book.id || !book.fileUrl}
                  onClick={() => handleDownload(book)}
                >
                  {downloadingId === book.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                </Button>
              </CardFooter>
            </Card>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-lg font-medium">Hakuna vitabu vilivyopatikana</p>
          <p className="text-sm mt-1">Jaribu kutafuta kwa maneno mengine</p>
        </div>
      )}
    </>
  )
}
