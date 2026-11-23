"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { CategoryBadges } from "@/components/ui/category-badges"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MobileSearchHeader } from "@/components/ui/mobile-search-header"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Bookmark, BookmarkCheck, Download, Headphones, Loader2, Play, Search, Share2 } from "lucide-react"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { shareContent } from "@/lib/utils/share"
import { downloadFile } from "@/lib/utils/download"
import { formatDuration } from "@/lib/utils/duration"
import type { Audio } from "@/lib/types"
import Image from "next/image"
import Link from "next/link"

interface AudioGridProps {
  audios: Audio[]
}

export function AudioGrid({ audios }: AudioGridProps) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("Zote")
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { toast } = useToast()
  const categories = useMemo(
    () => ["Zote", ...new Set(audios.flatMap((audio) => audio.categories).sort((a, b) => a.localeCompare(b, "sw")))],
    [audios],
  )

  const filtered = useMemo(() => {
    return audios.filter((a) => {
      const matchSearch =
        a.title.toLowerCase().includes(search.toLowerCase()) ||
        a.author.toLowerCase().includes(search.toLowerCase())
      const matchCat = category === "Zote" || a.categories.includes(category)
      return matchSearch && matchCat
    })
  }, [audios, search, category])

  const handleBookmark = async (audioId: string) => {
    const wasBookmarked = isBookmarked("media", audioId)
    const ok = await toggleBookmark("media", audioId)
    if (!ok) return
    toast(wasBookmarked ? { title: "Alama imeondolewa" } : { title: "Imehifadhiwa", description: "Sauti imehifadhiwa kwenye alama zako" })
  }

  const handleShare = async (audio: Audio) => {
    await shareContent(audio.title, `${audio.title} na ${audio.author}\n\n${audio.description}`)
  }

  const handleDownload = async (audio: Audio) => {
    if (!audio.fileUrl) return
    setDownloadingId(audio.id)
    try {
      await downloadFile(audio.fileUrl, audio.title)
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
        title="Sauti"
        description="Sikiliza Qur'ani, dua na mihadhara"
        value={search}
        onValueChange={setSearch}
        label="Tafuta sauti au mwandishi"
        placeholder="Tafuta sauti au mwandishi..."
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-lg:hidden">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tafuta sauti au mwandishi..."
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
            {categories.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden" role="group" aria-label="Chuja sauti kwa aina">
        {categories.map((item) => (
          <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`min-h-10 shrink-0 rounded-full border px-3.5 text-[12.5px] font-semibold ${category === item ? "border-primary bg-primary text-white" : "border-border bg-[var(--m-surface)] text-foreground"}`}>
            {item}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Sauti {filtered.length} zinapatikana
      </p>

      {/* Mobile listening surface: one featured track followed by compact rows. */}
      <div className="space-y-3 lg:hidden">
        {filtered[0] && (
          <Link href={`/sauti/${filtered[0].id}`} className="block rounded-[22px] border border-[#C8A04A]/50 p-[18px] text-white shadow-[0_14px_30px_rgba(5,46,39,0.2)] outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]" style={{ background: "linear-gradient(160deg,#0B4A3D,#052E27)" }}>
            <span className="text-xs font-bold text-[#F3E7C6]">Maktaba ya Sauti</span>
            <span className="font-fraunces mt-0.5 block text-[22px] font-bold leading-tight">{filtered[0].title}</span>
            <span className="mt-1 block text-[12.5px] text-[#A9C9BF]">{filtered[0].categories[0] ?? "Sauti"}{filtered[0].durationSeconds ? ` · ${formatDuration(filtered[0].durationSeconds)}` : ""}</span>
            <span aria-hidden="true" className="my-3 flex h-11 items-center gap-[3px] opacity-45">
              {Array.from({ length: 40 }, (_, index) => <i key={index} className="flex-1 rounded-sm bg-[#C8A04A]" style={{ height: `${10 + ((index * 17) % 31)}px` }} />)}
            </span>
            <span className="flex items-center justify-between"><span className="text-xs text-[#A9C9BF]">{filtered[0].author}</span><span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#C8A04A] px-4 text-xs font-bold text-[#052E27]"><Play className="h-4 w-4 fill-current" /> Fungua kichezaji</span></span>
          </Link>
        )}
        {filtered.slice(1).map((audio) => (
          <Link key={audio.id} href={`/sauti/${audio.id}`} className="flex min-h-[66px] items-center gap-3 rounded-2xl border border-border bg-[var(--m-surface)] p-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--m-seamint)] text-primary"><Play className="ml-0.5 h-[18px] w-[18px] fill-current" /></span>
            <span className="min-w-0 flex-1"><span className="block line-clamp-1 text-[14.5px] font-bold">{audio.title}</span><span className="block line-clamp-1 text-xs text-muted-foreground">{audio.categories[0] ?? audio.author}</span></span>
            <span className="shrink-0 text-xs font-semibold text-primary">{audio.durationSeconds ? formatDuration(audio.durationSeconds) : "Sikiliza"}</span>
          </Link>
        ))}
      </div>

      {/* Original desktop grid */}
      <div className="hidden gap-5 sm:grid-cols-2 lg:grid lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((audio) => {
          const booked = isBookmarked("media", audio.id)
          return (
            <Card key={audio.id} className="overflow-hidden flex flex-col hover:shadow-md transition-shadow border-border/60">
              {/* Cover */}
              <div className="relative h-48 bg-muted overflow-hidden">
                {audio.coverUrl ? (
                  <Image
                    src={audio.coverUrl}
                    alt={audio.title}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Headphones className="h-16 w-16 text-muted-foreground/30" />
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <CategoryBadges categories={audio.categories} />
                </div>
              </div>

              <CardContent className="flex-1 p-4 space-y-2">
                <h3 className="font-bold text-base leading-tight line-clamp-2">{audio.title}</h3>
                <p className="text-sm text-muted-foreground">{audio.author}</p>
                <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{audio.description}</p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1">
                  {audio.durationSeconds && <span>{formatDuration(audio.durationSeconds)}</span>}
                  {audio.publishedYear && <span>•</span>}
                  {audio.publishedYear && <span>{audio.publishedYear}</span>}
                  <span>•</span>
                  <span>{audio.downloadCount.toLocaleString()} pakuzi</span>
                </div>
              </CardContent>

              <CardFooter className="p-3 pt-0 flex gap-2">
                <Link href={`/sauti/${audio.id}`} className="flex-1">
                  <Button size="sm" className="w-full gap-1.5">
                    <Headphones className="h-3.5 w-3.5" />
                    Sikiliza
                  </Button>
                </Link>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleBookmark(audio.id)}>
                  {booked ? <BookmarkCheck className="h-3.5 w-3.5 text-primary" /> : <Bookmark className="h-3.5 w-3.5" />}
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleShare(audio)}>
                  <Share2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  title="Pakua sauti"
                  disabled={downloadingId === audio.id || !audio.fileUrl}
                  onClick={() => handleDownload(audio)}
                >
                  {downloadingId === audio.id ? (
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
          <Headphones className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-lg font-medium">Hakuna sauti zilizopatikana</p>
          <p className="text-sm mt-1">Jaribu kutafuta kwa maneno mengine</p>
        </div>
      )}
    </>
  )
}
