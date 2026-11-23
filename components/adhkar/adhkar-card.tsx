"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Bookmark, BookmarkCheck, Check, Copy, RotateCcw, Share2 } from "lucide-react"
import { CopyActionsSheet } from "@/components/ui/copy-actions-sheet"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { copyToClipboard, shareContent } from "@/lib/utils/share"
import { cn } from "@/lib/utils"
import { drawShareImage, downloadCanvasAsImage } from "@/lib/utils/share-image"
import { ADHKAR_PROGRESS_EVENT, ADHKAR_PROGRESS_STORAGE_KEY, incrementAdhkarProgress, readAdhkarProgress, writeAdhkarProgress } from "@/lib/utils/adhkar-progress"
import type { Adhkar } from "@/lib/types"

interface AdhkarCardProps {
  adhkar: Adhkar
}

export function AdhkarCard({ adhkar }: AdhkarCardProps) {
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { toast } = useToast()
  const [downloading, setDownloading] = useState(false)
  const [repeatCount, setRepeatCount] = useState(0)
  const [counting, setCounting] = useState(false)
  const countingRef = useRef(false)

  useEffect(() => {
    const syncCount = () => {
      setRepeatCount(Math.min(adhkar.count, readAdhkarProgress()[adhkar.id] ?? 0))
    }
    const syncStorage = (event: StorageEvent) => {
      if (event.key === ADHKAR_PROGRESS_STORAGE_KEY) syncCount()
    }
    syncCount()
    window.addEventListener(ADHKAR_PROGRESS_EVENT, syncCount)
    window.addEventListener("storage", syncStorage)
    return () => {
      window.removeEventListener(ADHKAR_PROGRESS_EVENT, syncCount)
      window.removeEventListener("storage", syncStorage)
    }
  }, [adhkar.count, adhkar.id])

  const bookmarked = isBookmarked("adhkar", adhkar.id)

  const handleBookmark = async () => {
    const wasBookmarked = bookmarked
    const ok = await toggleBookmark("adhkar", adhkar.id)
    if (!ok) return
    toast(
      wasBookmarked
        ? { title: "Alama imeondolewa", description: "Adhkar imeondolewa kwenye alama zako" }
        : { title: "Imehifadhiwa", description: "Adhkar imehifadhiwa kwenye alama zako" },
    )
  }

  const handleCopy = async () => {
    const text = `${adhkar.arabicText}\n\n${adhkar.swahiliTranslation}\n\n(${adhkar.transliteration})\n\nMara: ${adhkar.count} | Chanzo: ${adhkar.reference}`
    const ok = await copyToClipboard(text)
    toast({ title: ok ? "Imenakiliwa" : "Kunakili kumeshindikana", variant: ok ? "default" : "destructive" })
  }

  const handleShare = async () => {
    const text = `${adhkar.arabicText}\n\n${adhkar.swahiliTranslation}\n\nChanzo: ${adhkar.reference}`
    const shared = await shareContent("Adhkar", text)
    if (!shared) toast({ title: "Kushiriki hakuwezekani", description: "Nakili maandishi badala yake" })
  }

  const incrementRepeat = async () => {
    if (countingRef.current || repeatCount >= adhkar.count) return
    countingRef.current = true
    setCounting(true)
    try {
      const result = await incrementAdhkarProgress(adhkar.id, adhkar.count)
      setRepeatCount(result.count)
      if (result.completedNow) {
        toast({ title: "Hongera!", description: "Umekamilisha adhkar hii." })
      }
    } finally {
      countingRef.current = false
      setCounting(false)
    }
  }

  const resetRepeat = async () => {
    countingRef.current = true
    setCounting(true)
    try {
      await writeAdhkarProgress(adhkar.id, 0)
      setRepeatCount(0)
    } finally {
      countingRef.current = false
      setCounting(false)
    }
  }

  const handleDownload = useCallback(async () => {
    setDownloading(true)
    try {
      const canvas = drawShareImage({
        title: "Adhkar",
        meta: `Mara: ${adhkar.count}x`,
        arabicText: adhkar.arabicText,
        translation: adhkar.swahiliTranslation,
        noteLabel: "Faida",
        note: adhkar.benefit,
        source: adhkar.reference,
      })
      downloadCanvasAsImage(canvas, "adhkar")
      toast({ title: "Imepakuliwa", description: "Adhkar imepakuliwa kama picha" })
    } catch {
      toast({ title: "Imeshindikana kupakua", variant: "destructive" })
    } finally {
      setDownloading(false)
    }
  }, [adhkar, toast])

  return (
    <Card className="overflow-hidden border border-primary/10 shadow-sm transition-shadow hover:shadow-md max-lg:gold-bar max-lg:rounded-[20px] max-lg:border-[var(--m-line)] max-lg:shadow-[0_4px_14px_rgba(5,46,39,0.06)]">
      <CardContent className="p-6 max-lg:p-4">
        <div className="mb-4 flex items-center justify-between gap-2 max-lg:mb-3">
          <span className="hidden rounded-full bg-[var(--m-sand)] px-3 py-1 text-xs font-bold text-[var(--m-golddim)] max-lg:inline-flex">
            Mara {adhkar.count}x
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBookmark}
            className={cn(
              "h-9 w-9 transition-colors max-lg:grid max-lg:h-11 max-lg:w-11 max-lg:place-items-center max-lg:rounded-full",
              bookmarked
                ? "max-lg:bg-[var(--m-seamint)] max-lg:text-[var(--m-emerald)]"
                : "max-lg:text-primary",
            )}
            aria-label={bookmarked ? "Ondoa alama" : "Weka alama"}
          >
            {bookmarked ? (
              <BookmarkCheck className="h-5 w-5 text-primary max-lg:text-current max-lg:fill-current" />
            ) : (
              <Bookmark className="h-5 w-5" />
            )}
          </Button>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl border border-border/70 bg-[var(--m-paper)] px-4 py-5 text-center max-lg:px-3 max-lg:py-4 lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
            <p className="arabic-text text-2xl leading-loose text-foreground max-lg:text-[24px] max-lg:leading-[1.9] max-lg:text-[var(--m-ink)]" dir="rtl">
              {adhkar.arabicText}
            </p>
          </div>
          <p className="text-center text-sm italic leading-relaxed text-muted-foreground">{adhkar.transliteration}</p>
          <p className="text-left text-base leading-relaxed text-foreground">{adhkar.swahiliTranslation}</p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-[var(--m-chokaa)] p-3 lg:hidden">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">Rudia adhkar hii</p>
            <p className="font-fraunces text-xl font-bold text-primary" aria-live="polite">
              {repeatCount} <span className="font-sans text-sm font-medium text-muted-foreground">/ {adhkar.count}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button type="button" variant="ghost" size="icon" onClick={resetRepeat} disabled={repeatCount === 0 || counting} aria-label="Anza upya hesabu" className="h-11 w-11 rounded-full">
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button type="button" onClick={incrementRepeat} disabled={repeatCount >= adhkar.count || counting} className="min-h-11 min-w-11 rounded-full px-4">
              {repeatCount >= adhkar.count ? <><Check className="mr-1.5 h-4 w-4" /> Imekamilika</> : "Hesabu"}
            </Button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-5 text-sm text-muted-foreground max-lg:mt-4 max-lg:gap-2 max-lg:pt-4 max-lg:text-xs">
          <span className="max-lg:hidden"><span className="font-medium text-foreground">Mara:</span> {adhkar.count}x</span>
          <span className="max-lg:hidden">•</span>
          <span><span className="font-medium text-foreground">Chanzo:</span> {adhkar.reference}</span>
        </div>

        {adhkar.benefit && (
          <div className="mt-3 bg-muted border border-border rounded-lg p-3">
            <p className="text-sm text-muted-foreground leading-relaxed">
              <span className="font-semibold text-primary">Faida: </span>
              {adhkar.benefit}
            </p>
          </div>
        )}

        <div className="flex items-center gap-3 mt-5">
          <CopyActionsSheet
            trigger={
              <Button variant="outline" size="sm" disabled={downloading} className="flex-1 bg-transparent">
                <Copy className="mr-2 h-4 w-4" />
                Nakili
              </Button>
            }
            description="Chagua unavyotaka kuhifadhi au kushiriki adhkar hii."
            onCopy={handleCopy}
            onDownload={handleDownload}
            downloading={downloading}
          />
          <Button variant="outline" size="sm" onClick={handleShare} className="flex-1 bg-transparent">
            <Share2 className="mr-2 h-4 w-4" />
            Shiriki
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
