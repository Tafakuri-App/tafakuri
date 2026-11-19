"use client"

import { useCallback, useMemo, useState } from "react"
import { Bookmark, BookmarkCheck, Copy, Share2, Sparkles, Star } from "lucide-react"
import { CopyActionsSheet } from "@/components/ui/copy-actions-sheet"
import { MobileSearchHeader } from "@/components/ui/mobile-search-header"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { copyToClipboard, shareContent } from "@/lib/utils/share"
import { drawShareImage, downloadCanvasAsImage } from "@/lib/utils/share-image"
import type { Hadith } from "@/lib/types"
import { cn } from "@/lib/utils"

interface HadithBrowserProps {
  dailyHadith: Hadith | null
  hadiths: Hadith[]
}

/** Short quote-style row title (mockup .row b). */
function shortTitle(text: string) {
  const words = text.split(" ")
  const t = words.slice(0, 6).join(" ")
  return words.length > 6 ? `${t}…` : t
}

function RowActions({ hadith, daily = false }: { hadith: Hadith; daily?: boolean }) {
  const { toast } = useToast()
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const [downloading, setDownloading] = useState(false)
  const bookmarked = isBookmarked("hadith", hadith.id)

  const handleBookmark = async () => {
    const wasBookmarked = bookmarked
    const ok = await toggleBookmark("hadith", hadith.id)
    if (ok) {
      toast(wasBookmarked ? { title: "Alama imeondolewa" } : { title: "Alama imewekwa" })
    }
  }

  const text = `${hadith.arabicText}\n\n${hadith.swahiliTranslation}\n\nMsimuliaji: ${hadith.narrator}\nChanzo: ${hadith.source}`

  const handleCopy = async () => {
    const ok = await copyToClipboard(text)
    toast({ title: ok ? "Imenakiliwa" : "Kunakili kumeshindikana", variant: ok ? "default" : "destructive" })
  }

  const handleDownload = useCallback(async () => {
    setDownloading(true)
    try {
      const canvas = drawShareImage({
        title: "Hadith",
        meta: hadith.categories.join(", "),
        arabicText: hadith.arabicText,
        translation: hadith.swahiliTranslation,
        source: `${hadith.narrator} — ${hadith.source}`,
      })
      downloadCanvasAsImage(canvas, "hadith")
      toast({ title: "Imepakuliwa", description: "Hadith imepakuliwa kama picha" })
    } catch {
      toast({ title: "Imeshindikana kupakua", variant: "destructive" })
    } finally {
      setDownloading(false)
    }
  }, [hadith, toast])

  return (
    <div className={cn("mt-3 flex gap-2 border-t border-dashed border-[#DCE5DE] pt-3", daily ? "justify-center" : "justify-start")}>
      <button
        type="button"
        onClick={handleBookmark}
        className="flex min-h-11 items-center gap-1.5 rounded-full bg-[#F1F4EE] px-3 py-1.5 text-xs font-semibold text-primary active:scale-95"
      >
        {bookmarked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
        {bookmarked ? "Imehifadhiwa" : "Hifadhi"}
      </button>
      <CopyActionsSheet
        trigger={
          <button
            type="button"
            disabled={downloading}
            className="flex min-h-11 items-center gap-1.5 rounded-full bg-[#F1F4EE] px-3 py-1.5 text-xs font-semibold text-primary active:scale-95"
          >
            <Copy className="h-3.5 w-3.5" />
            Nakili
          </button>
        }
        description="Chagua unavyotaka kuhifadhi au kushiriki hadithi hii."
        onCopy={handleCopy}
        onDownload={handleDownload}
        downloading={downloading}
      />
      <button
        type="button"
        onClick={async () => {
          const shared = await shareContent("Hadith", text)
          if (!shared) toast({ title: "Kushiriki hakuwezekani", description: "Nakili maandishi badala yake" })
        }}
        className="flex min-h-11 items-center gap-1.5 rounded-full bg-[#F1F4EE] px-3 py-1.5 text-xs font-semibold text-primary active:scale-95"
      >
        <Share2 className="h-3.5 w-3.5" />
        Shiriki
      </button>
    </div>
  )
}

/** One gold-bar hadith row (mockup .card). */
function HadithRow({ hadith, daily = false, overlapsHeader = false }: { hadith: Hadith; daily?: boolean; overlapsHeader?: boolean }) {
  const pill = hadith.categories[0]
  return (
    <article className={cn(daily ? "mihrab relative overflow-hidden px-[22px] pb-5 pt-8 text-center" : "gold-bar rounded-[18px] border border-[#DCE5DE] bg-white p-[18px]", overlapsHeader && "relative z-10 -mt-[56px]")}>
      {daily ? (
        <div className="flex flex-col items-center">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-primary">
            <Sparkles className="h-3.5 w-3.5 text-[#C8A04A]" />
            Hadith ya Leo
          </span>
          <span className="mt-1 text-xs text-muted-foreground">Mafundisho ya Mtume Muhammad (S.A.W)</span>
          {pill && <span className="mt-2 rounded-full bg-[#F7ECCF] px-2.5 py-0.5 text-[11px] font-bold text-[#7A5C16]">{pill}</span>}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-primary">
            <Star className="h-3.5 w-3.5 fill-[#C8A04A] text-[#C8A04A]" />
            {shortTitle(hadith.swahiliTranslation)}
          </span>
          {pill && <span className="rounded-full bg-[#F7ECCF] px-2.5 py-0.5 text-[11px] font-bold text-[#7A5C16]">{pill}</span>}
        </div>
      )}
      <p className={cn("arabic-text leading-[1.9] text-[#052E27]", daily ? "mt-3 text-center text-[27px]" : "mt-2.5 text-right text-[20px]")} dir="rtl">
        {hadith.arabicText}
      </p>
      <p className={cn("mt-1.5 text-sm leading-relaxed text-foreground", daily && "text-center")}>{hadith.swahiliTranslation}</p>
      <p className={cn("mt-2 text-[11.5px] leading-snug text-muted-foreground", daily && "text-center")}>
        Msimuliaji: {hadith.narrator}
        <br />
        Chanzo: {hadith.source}
      </p>
      <RowActions hadith={hadith} daily={daily} />
    </article>
  )
}

/**
 * Mobile hadith browser (mockup 03): category chips, optional search,
 * then gold-bar hadith rows. Desktop keeps the collection-card grid.
 */
export function HadithBrowser({ dailyHadith, hadiths }: HadithBrowserProps) {
  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const h of hadiths) for (const c of h.categories) set.add(c)
    return [...set].sort()
  }, [hadiths])

  const [active, setActive] = useState<string>("Zote")
  const [query, setQuery] = useState("")
  const [visibleLimit, setVisibleLimit] = useState(40)

  const filtered = useMemo(() => {
    let list = active === "Zote" ? hadiths : hadiths.filter((h) => h.categories.includes(active))
    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (h) =>
          h.swahiliTranslation.toLowerCase().includes(q) ||
          h.narrator.toLowerCase().includes(q) ||
          h.source.toLowerCase().includes(q) ||
          h.arabicText.includes(query.trim()),
      )
    }
    return list
  }, [hadiths, active, query])

  // The daily hadith appears first with its own tag when unfiltered.
  const showDaily = Boolean(dailyHadith && active === "Zote" && !query.trim())
  const matchingHadiths = showDaily && dailyHadith
    ? filtered.filter((hadith) => hadith.id !== dailyHadith.id)
    : filtered
  const displayedHadiths = matchingHadiths.slice(0, visibleLimit)

  return (
    <div>
      <MobileSearchHeader
        title="Hadith"
        description="Mafundisho ya Mtume Muhammad (S.A.W)"
        value={query}
        onValueChange={(value) => {
          setQuery(value)
          setVisibleLimit(40)
        }}
        placeholder="Tafuta hadith, msimuliaji au chanzo"
        label="Tafuta hadith"
        overlap={showDaily}
      />

      {/* "Hadith ya Leo" dome card overlapping the header (like /quran, /dua, /video) */}
      {showDaily && dailyHadith && <HadithRow hadith={dailyHadith} daily overlapsHeader />}

      {/* Mockup ".chips2" category pills — below the dome card */}
      <div className={cn("-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", showDaily ? "mt-4" : "mt-3")} role="group" aria-label="Chuja hadith kwa kategoria">
        {["Zote", ...categories].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setActive(c)
              setVisibleLimit(40)
              // The dome card only shows on "Zote"; picking another category
              // removes it and shifts the layout, so return to the top.
              window.scrollTo({ top: 0 })
            }}
            aria-pressed={active === c}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-2 text-[12.5px] font-semibold transition-colors",
              active === c
                ? "border-[#0B5D4B] bg-[#0B5D4B] text-white"
                : "border-[#DCE5DE] bg-white text-foreground",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Rows */}
      <div className="mt-3 space-y-2.5">
        {displayedHadiths.map((h) => (
          <HadithRow key={h.id} hadith={h} />
        ))}
        {displayedHadiths.length === 0 && !showDaily && (
          <p className="py-8 text-center text-sm text-muted-foreground">Hakuna hadith zilizopatikana.</p>
        )}
        {matchingHadiths.length > visibleLimit && (
          <button
            type="button"
            onClick={() => setVisibleLimit((limit) => limit + 40)}
            className="min-h-11 w-full rounded-full border border-border bg-white text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Onyesha hadith nyingine
          </button>
        )}
      </div>
    </div>
  )
}
