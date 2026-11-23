"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { BookOpen, Bookmark, BookmarkCheck, ChevronRight, CloudRain, Heart, Moon, Plane, ShieldPlus, Sparkles, Sun, Utensils, Share2 } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { MobileSearchField } from "@/components/ui/mobile-search-field"
import type { Dua } from "@/lib/types"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { shareContentWithFallback } from "@/lib/utils/share"

interface DuaMobileBrowserProps {
  duas: Dua[]
  categories: Array<{ name: string; count: number }>
  /** Index of the daily "Dua ya Leo" in `duas` (server-computed rotation). */
  featuredIndex?: number
}

const categoryStyle: Record<string, { icon: LucideIcon; tint: string; iconColor: string; href: string }> = {
  Asubuhi: { icon: Sun, tint: "#F7ECCF", iconColor: "#9A7516", href: "Kila Siku" },
  Jioni: { icon: Moon, tint: "#E8E2F3", iconColor: "#5C4A9C", href: "Kila Siku" },
  "Kula na Kunywa": { icon: Utensils, tint: "#F6E4DC", iconColor: "#B4572F", href: "Chakula" },
  Kusafiri: { icon: Plane, tint: "#E3ECF6", iconColor: "#2F5D8C", href: "Safari" },
  Kulala: { icon: Moon, tint: "#DCEFEF", iconColor: "#1D7A7A", href: "Kila Siku" },
  Msikitini: { icon: BookOpen, tint: "#DDF0E7", iconColor: "#0B5D4B", href: "Kila Siku" },
  Ugonjwa: { icon: ShieldPlus, tint: "#F6E4DC", iconColor: "#B4572F", href: "Afya" },
  Mvua: { icon: CloudRain, tint: "#E3ECF6", iconColor: "#2F5D8C", href: "Kila Siku" },
  Afya: { icon: ShieldPlus, tint: "#F6E4DC", iconColor: "#B4572F", href: "Afya" },
  Elimu: { icon: BookOpen, tint: "#E3ECF6", iconColor: "#2F5D8C", href: "Elimu" },
  Faraja: { icon: Heart, tint: "#F6E4DC", iconColor: "#A05C3B", href: "Faraja" },
  "Kila Siku": { icon: Sun, tint: "#F7ECCF", iconColor: "#9A7516", href: "Kila Siku" },
  "Kuanza Jambo": { icon: Sparkles, tint: "#E8E2F3", iconColor: "#5C4A9C", href: "Kuanza Jambo" },
  Qurani: { icon: BookOpen, tint: "#DDF0E7", iconColor: "#0B5D4B", href: "Qurani" },
  Shukrani: { icon: Heart, tint: "#F6E4DC", iconColor: "#A05C3B", href: "Shukrani" },
}

function categoryFor(dua: Dua) {
  return dua.categories[0] ?? dua.occasion ?? "Kila Siku"
}

export function DuaMobileBrowser({ duas, categories, featuredIndex = 0 }: DuaMobileBrowserProps) {
  const [query, setQuery] = useState("")
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { toast } = useToast()
  const featured = duas.length > 0 ? duas[featuredIndex % duas.length] : undefined

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase()
    if (!term) return duas.slice(0, 8)
    return duas.filter((dua) =>
      [dua.occasion, dua.swahiliTranslation, dua.arabicText, ...dua.categories]
        .some((value) => value.toLocaleLowerCase().includes(term)),
    ).slice(0, 12)
  }, [duas, query])
  const featuredSaved = featured ? isBookmarked("dua", featured.id) : false

  const saveDua = async (dua: Dua) => {
    const wasSaved = isBookmarked("dua", dua.id)
    if (await toggleBookmark("dua", dua.id)) {
      toast({ title: wasSaved ? "Alama imeondolewa" : "Dua imehifadhiwa" })
    }
  }

  const shareDua = async (dua: Dua) => {
    const text = `${dua.arabicText}\n\n${dua.swahiliTranslation}${dua.transliteration ? `\n\n${dua.transliteration}` : ""}\n\nTukio: ${dua.occasion}${dua.reference ? `\nChanzo: ${dua.reference}` : ""}`
    const result = await shareContentWithFallback(dua.occasion, text)
    if (result === "shared") toast({ title: "Dua imeshirikiwa" })
    if (result === "copied") toast({ title: "Dua imenakiliwa", description: "Maandishi yako tayari kushirikiwa." })
    if (result === "failed") toast({ title: "Kushiriki kumeshindikana", description: "Tafadhali jaribu tena.", variant: "destructive" })
  }

  return (
    <div className="lg:hidden">
      <div className={`star-pattern -mx-4 bg-[#052E27] px-4 ${featured && !query ? "pb-[74px]" : "pb-5"} pt-3 text-white`}>
        <h1 className="font-fraunces text-[30px] font-bold leading-[1.15]">Dua</h1>
        <p className="mt-1 text-[13.5px] text-[#C9DDD6]">Dua za kila siku kwa kila hali</p>
        <MobileSearchField
          value={query}
          onValueChange={setQuery}
          label="Tafuta dua"
          placeholder="Tafuta dua, mfano: kulala"
          variant="night"
          className="mt-3"
        />
      </div>

      {featured && !query && (
        <article className="mihrab relative z-10 -mt-[56px] overflow-hidden px-[22px] pb-5 pt-8 text-center">
          <p className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-primary">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-[#C8A04A]" /> Dua ya Leo
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{featured.occasion}</p>
          <p className="arabic-text mt-3 text-center text-[29px] leading-[1.9] text-[var(--m-ink)]" dir="rtl">{featured.arabicText}</p>
          <p className="mt-2 text-sm leading-relaxed">{featured.swahiliTranslation}</p>
          {featured.reference && <span className="mt-2 inline-flex rounded-full bg-[var(--m-seamint)] px-2.5 py-1 text-[11.5px] font-bold text-primary">{featured.reference}</span>}
          <div className="mt-3.5 flex items-center justify-center gap-2 border-t border-dashed border-border pt-3">
            <button type="button" onClick={() => void saveDua(featured)} aria-label={featuredSaved ? "Ondoa dua ya leo kwenye alama" : "Hifadhi dua ya leo"} aria-pressed={featuredSaved} className={`grid h-10 w-10 place-items-center rounded-full transition-colors ${featuredSaved ? "bg-[var(--m-seamint)] text-[var(--m-emerald)]" : "bg-background text-primary"}`}>
              {featuredSaved ? <BookmarkCheck aria-hidden="true" className="h-4 w-4 fill-current" /> : <Bookmark aria-hidden="true" className="h-4 w-4" />}
            </button>
            <button type="button" onClick={() => void shareDua(featured)} aria-label="Shiriki dua ya leo" className="grid h-10 w-10 place-items-center rounded-full bg-background text-primary"><Share2 className="h-4 w-4" /></button>
            <Link href={`/dua/${encodeURIComponent(categoryFor(featured))}`} className="inline-flex h-10 items-center rounded-full bg-primary px-4 text-xs font-bold text-white">Soma zaidi <ChevronRight className="ml-1 h-3.5 w-3.5" /></Link>
          </div>
        </article>
      )}

      {!query && (
        <section className="mt-6">
          <h2 className="font-fraunces text-[21px] font-bold">Makundi ya Dua</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {categories.slice(0, 8).map(({ name, count }) => {
              const style = categoryStyle[name] ?? { icon: Heart, tint: "#DDF0E7", iconColor: "#0B5D4B", href: name }
              const Icon = style.icon
              return (
                <Link key={name} href={`/dua/${encodeURIComponent(style.href === "Kila Siku" ? name : style.href)}`} className="flex min-h-[62px] items-center gap-2.5 rounded-2xl border border-border bg-[var(--m-surface)] px-2.5 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ backgroundColor: style.tint }}><Icon aria-hidden="true" className="h-5 w-5" style={{ color: style.iconColor }} /></span>
                  <span className="min-w-0"><span className="block text-[12.5px] font-bold leading-tight">{name}</span><span className="text-[11px] text-muted-foreground">Dua {count}</span></span>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      <section className="mt-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-fraunces text-[21px] font-bold">{query ? "Matokeo ya utafutaji" : "Dua Maarufu"}</h2>
          {!query && <Link href="/dua" className="text-[12.5px] font-bold text-primary">Zote ›</Link>}
        </div>
        <div className="space-y-2.5">
          {filtered.map((dua) => {
            const saved = isBookmarked("dua", dua.id)
            return (
              <article key={dua.id} className="gold-bar flex flex-col gap-2 rounded-[18px] border border-border bg-[var(--m-surface)] p-3.5">
                {/* Row 1: category pill beside the favorite icon */}
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/dua/${encodeURIComponent(categoryFor(dua))}`} className="inline-flex rounded-full bg-[var(--m-seamint)] px-2.5 py-0.5 text-[11px] font-bold text-primary">
                    {categoryFor(dua)}
                  </Link>
                  <button type="button" onClick={() => void saveDua(dua)} aria-label={saved ? "Ondoa dua kwenye alama" : "Hifadhi dua"} aria-pressed={saved} className={`grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full transition-colors ${saved ? "bg-[var(--m-seamint)] text-[var(--m-emerald)]" : "text-primary"}`}>
                    {saved ? <BookmarkCheck aria-hidden="true" className="h-[18px] w-[18px] fill-current" /> : <Bookmark aria-hidden="true" className="h-[18px] w-[18px]" />}
                  </button>
                </div>
                {/* Row 2: title + arabic text beside the share icon */}
                <div className="flex items-start gap-2.5">
                  <Link href={`/dua/${encodeURIComponent(categoryFor(dua))}`} className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-bold leading-snug">{dua.occasion}</span>
                    <span className="arabic-text mt-1.5 block text-right text-[20px] leading-[1.9] text-[var(--m-ink)]" dir="rtl">{dua.arabicText}</span>
                  </Link>
                  <button type="button" onClick={() => void shareDua(dua)} aria-label="Shiriki dua" className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full text-primary"><Share2 className="h-[18px] w-[18px]" /></button>
                </div>
              </article>
            )
          })}
          {filtered.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Hakuna dua zilizopatikana.</p>}
        </div>
      </section>
    </div>
  )
}
