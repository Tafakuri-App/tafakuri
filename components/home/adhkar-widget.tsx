"use client"

import { useEffect, useRef, useState, useCallback, useSyncExternalStore, type TouchEvent } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Bookmark, BookmarkCheck, Copy, Share2, Sparkles, Sun, Moon, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react"
import Link from "next/link"
import { CopyActionsSheet } from "@/components/ui/copy-actions-sheet"
import { useToast } from "@/hooks/use-toast"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"
import { getDB } from "@/lib/offline/db"
import { mapAdhkar } from "@/lib/mappers"
import type { Adhkar } from "@/lib/types"
import { copyToClipboard, shareContent } from "@/lib/utils/share"
import { DEFAULT_ROTATION_SETTINGS, getAdhkarRotateSeconds, getAdhkarSlot, type RotationSettings } from "@/lib/utils/rotation"
import { getActiveOccasionItemIds } from "@/lib/utils/occasions"
import { downloadCanvasAsImage, drawShareImage } from "@/lib/utils/share-image"

const MOBILE_MEDIA_QUERY = "(max-width: 1023.98px)"

function subscribeToViewport(onChange: () => void) {
  const query = window.matchMedia(MOBILE_MEDIA_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function getIsMobileViewport() {
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches
}

function useIsMobileViewport() {
  return useSyncExternalStore(subscribeToViewport, getIsMobileViewport, () => false)
}

interface AdhkarWidgetProps {
  rotationSettings?: RotationSettings
  /** Tight single-column layout for the mobile home carousel slide. */
  compact?: boolean
  initialSlot?: "asubuhi" | "jioni"
}

export function AdhkarWidget({ rotationSettings = DEFAULT_ROTATION_SETTINGS, compact = false, initialSlot }: AdhkarWidgetProps) {
  const { toast } = useToast()
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const isMobileViewport = useIsMobileViewport()

  const [slot, setSlot] = useState<"asubuhi" | "jioni">(() => initialSlot ?? getAdhkarSlot(rotationSettings))
  // True once the user taps Asubuhi/Jioni themselves; cleared when the
  // sunrise/sunset boundary next moves the automatic slot.
  const manualSlotRef = useRef(false)
  const rotateMs = getAdhkarRotateSeconds(rotationSettings, slot) * 1000
  const [adhkarList, setAdhkarList] = useState<Adhkar[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [downloading, setDownloading] = useState(false)
  const [occasionName, setOccasionName] = useState<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const touchStartXRef = useRef<number | null>(null)

  // Load adhkar — an active occasion's pool (e.g. Ramadhani) takes priority
  // over the normal asubuhi/jioni slot rotation, falling back automatically
  // whenever no occasion is configured or active. When offline, the
  // IndexedDB adhkar store (synced by ContentPrecache) keeps the widget
  // working with the last synced content.
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (compact !== isMobileViewport) return

    let active = true
    const supabase = createClient()

    async function loadOffline() {
      try {
        const db = await getDB()
        const all = await db.getAll("adhkar")
        const scoped = all
          .filter((a) => a.slot === slot)
          .sort((a, b) => a.order - b.order)
        if (!active) return
        setAdhkarList(scoped)
        setCurrentIndex(0)
        setOccasionName(null)
      } catch {
        // No network and no offline copy - the widget stays skeleton until
        // a future online visit.
      }
    }

    async function load() {
      try {
        const occasion = await getActiveOccasionItemIds(supabase, "adhkar")
        if (!active) return

        if (occasion) {
          const { data, error } = await supabase.from("adhkar").select("*").in("id", occasion.itemIds)
          if (!active) return
          if (error) throw error
          const byId = new Map((data ?? []).map((row) => [row.id, row]))
          const ordered = occasion.itemIds.map((id) => byId.get(id)).filter((row): row is NonNullable<typeof row> => !!row)
          setAdhkarList(ordered.map(mapAdhkar))
          setCurrentIndex(0)
          setOccasionName(occasion.occasionName)
          setLoading(false)
          return
        }

        setOccasionName(null)
        const { data, error } = await supabase
          .from("adhkar")
          .select("*")
          .eq("slot", slot)
          .order("sort_order", { ascending: true })
        if (!active) return
        if (error) throw error
        setAdhkarList((data ?? []).map(mapAdhkar))
        setCurrentIndex(0)
        setLoading(false)
      } catch {
        // Network or storage failure - try the offline copy before giving up.
        if (!active) return
        await loadOffline()
        if (active) setLoading(false)
      }
    }

    setLoading(true)
    load()
    return () => {
      active = false
    }
  }, [slot, compact, isMobileViewport])

  // Auto-rotate. The per-second countdown lives in its own child component
  // (RotationCountdown below) so this interval — and this re-render — only
  // fires once per full rotation, not once per second. Re-rendering the
  // whole card (icons, Dialog, etc.) every second was visibly heavy on
  // low-end devices, showing up as repaint/ghosting artifacts on the
  // bottom icon row.
  useEffect(() => {
    if (compact !== isMobileViewport) return
    if (!adhkarList.length) return
    if (intervalRef.current) clearInterval(intervalRef.current)

    intervalRef.current = setInterval(() => {
      setCurrentIndex((i) => (i + 1) % adhkarList.length)
    }, rotateMs)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [adhkarList, rotateMs, compact, isMobileViewport, currentIndex])

  // Re-check the morning/evening boundary every minute so a page left open
  // across sunrise/sunset flips to the right slot without a reload. A manual
  // Asubuhi/Jioni pick wins until the next boundary is actually crossed.
  useEffect(() => {
    let lastAuto = getAdhkarSlot(rotationSettings)
    const id = setInterval(() => {
      const auto = getAdhkarSlot(rotationSettings)
      if (auto !== lastAuto) {
        lastAuto = auto
        manualSlotRef.current = false
      }
      if (!manualSlotRef.current) setSlot(auto)
    }, 60_000)
    return () => clearInterval(id)
  }, [rotationSettings])

  const adhkar = adhkarList[currentIndex]

  const handlePrev = () => {
    setCurrentIndex((i) => (i - 1 + adhkarList.length) % adhkarList.length)
  }
  const handleNext = () => {
    setCurrentIndex((i) => (i + 1) % adhkarList.length)
  }
  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null
  }
  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current
    touchStartXRef.current = null
    const endX = event.changedTouches[0]?.clientX
    if (startX == null || endX == null) return
    if (endX - startX <= -48) handleNext()
    if (endX - startX >= 48) handlePrev()
  }

  const bookmarked = adhkar ? isBookmarked("adhkar", adhkar.id) : false

  const handleBookmark = async () => {
    if (!adhkar) return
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
    if (!adhkar) return
    const text = `${adhkar.arabicText}\n\n${adhkar.swahiliTranslation}\n\n(${adhkar.transliteration})\n\nMara: ${adhkar.count} | Chanzo: ${adhkar.reference}`
    const ok = await copyToClipboard(text)
    toast({ title: ok ? "Imenakiliwa" : "Kunakili kumeshindikana", variant: ok ? "default" : "destructive" })
  }

  const handleShare = async () => {
    if (!adhkar) return
    const title = occasionName ? `Adhkar za ${occasionName}` : `Adhkar za ${slot === "asubuhi" ? "Asubuhi" : "Jioni"}`
    const text = `${adhkar.arabicText}\n\n${adhkar.swahiliTranslation}\n\nChanzo: ${adhkar.reference}`
    const shared = await shareContent(title, text)
    if (!shared) toast({ title: "Kushiriki hakuwezekani", description: "Nakili maandishi badala yake" })
  }

  const handleDownload = useCallback(async () => {
    if (!adhkar) return
    setDownloading(true)
    try {
      const title = occasionName ? `Adhkar za ${occasionName}` : `Adhkar za ${slot === "asubuhi" ? "Asubuhi" : "Jioni"}`
      const canvas = drawShareImage({
        title,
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
  }, [adhkar, slot, occasionName, toast])

  if (loading) {
    return (
      <Card
        className={cn(
          "overflow-hidden border-primary/20 shadow-lg max-lg:rounded-[18px]",
          compact && "max-lg:gold-bar max-lg:gap-3 max-lg:py-4 max-lg:border-[var(--m-line)] max-lg:shadow-[0_2px_10px_rgba(5,46,39,0.05)]",
        )}
        aria-busy="true"
      >
        <CardHeader className="pb-3 bg-gradient-to-br from-primary/10 to-primary/5 max-lg:px-4 max-lg:pt-3.5 max-lg:pb-2">
          <Skeleton className="h-6 w-56 max-lg:h-5 max-lg:w-40" />
          <div className="flex items-center gap-2 mt-2 max-lg:hidden">
            <Skeleton className="h-7 w-20 rounded-md" />
            <Skeleton className="h-7 w-20 rounded-md" />
          </div>
          <Skeleton className="h-1.5 w-full mt-2 rounded-full max-lg:hidden" />
        </CardHeader>
        <CardContent className="p-5 max-lg:p-4">
          <div className="grid gap-5 lg:grid-cols-2 max-lg:gap-3">
            <div className="space-y-4 max-lg:space-y-2.5">
              <Skeleton className="mx-auto h-28 w-full max-w-md rounded-xl" />
              <Skeleton className="h-5 w-3/4" />
            </div>
            <div className="space-y-3 max-lg:space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-16 w-full rounded-lg" />
              <div className="grid grid-cols-3 gap-1.5">
                <Skeleton className="h-8 rounded-md" />
                <Skeleton className="h-8 rounded-md" />
                <Skeleton className="h-8 rounded-md" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!adhkar) return null

  return (
    <Card
      className={cn(
        "touch-pan-y overflow-hidden border-primary/20 shadow-lg max-lg:rounded-[18px]",
        compact && "max-lg:gold-bar max-lg:gap-3 max-lg:py-4 max-lg:border-[var(--m-line)] max-lg:shadow-[0_2px_10px_rgba(5,46,39,0.05)]",
      )}
      ref={cardRef}
      onTouchStart={compact ? handleTouchStart : undefined}
      onTouchEnd={compact ? handleTouchEnd : undefined}
    >
      <CardHeader className="pb-3 bg-gradient-to-br from-primary/10 to-primary/5 max-lg:bg-transparent max-lg:px-4 max-lg:pb-1 max-lg:pt-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {occasionName ? (
              <Sparkles className="h-5 w-5 text-primary flex-shrink-0 max-lg:h-4 max-lg:w-4" />
            ) : slot === "asubuhi" ? (
              <Sun className="h-5 w-5 text-amber-500 flex-shrink-0 max-lg:h-4 max-lg:w-4" />
            ) : (
              <Moon className="h-5 w-5 text-indigo-400 flex-shrink-0 max-lg:h-4 max-lg:w-4" />
            )}
        <span className="font-bold text-lg truncate max-lg:text-[15px]">
              {occasionName ? `Adhkar za ${occasionName}` : `Adhkar za ${slot === "asubuhi" ? "Asubuhi" : "Jioni"}`}
            </span>
          </div>
          <Badge variant="outline" className="text-xs flex-shrink-0 max-lg:rounded-full max-lg:border-0 max-lg:bg-[var(--m-seamint)] max-lg:font-bold max-lg:text-primary">
            {currentIndex + 1} / {adhkarList.length}
          </Badge>
        </div>
        {!occasionName && !compact && (
          <div className="flex items-center gap-2 mt-2 max-lg:mt-2.5">
            <Button
              variant={slot === "asubuhi" ? "default" : "outline"}
              size="sm"
              className="h-7 text-xs flex-1 sm:flex-none max-lg:rounded-full max-lg:px-3.5"
              onClick={() => {
                manualSlotRef.current = true
                setSlot("asubuhi")
              }}
            >
              <Sun className="h-3 w-3 mr-1" />
              Asubuhi
            </Button>
            <Button
              variant={slot === "jioni" ? "default" : "outline"}
              size="sm"
              className="h-7 text-xs flex-1 sm:flex-none max-lg:rounded-full max-lg:px-3.5"
              onClick={() => {
                manualSlotRef.current = true
                setSlot("jioni")
              }}
            >
              <Moon className="h-3 w-3 mr-1" />
              Jioni
            </Button>
            <Link href={`/adhkar/${slot === "asubuhi" ? "Asubuhi" : "Jioni"}`} className="ml-auto">
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground max-lg:text-[12px] max-lg:font-bold max-lg:text-primary">
                Tazama Zote
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </div>
        )}
        {/* 10-min rotation progress */}
        {compact ? (
          <RotationCountdown
            rotateMs={rotateMs}
            resetKey={`${slot}-${currentIndex}`}
            label="Telezesha kushoto · inayofuata"
            compact
          />
        ) : <div className="max-lg:hidden">
          <RotationCountdown
            rotateMs={rotateMs}
            resetKey={`${slot}-${currentIndex}`}
            label={`Inabadilika kila sekunde ${rotateMs / 1000}`}
          />
        </div>}
      </CardHeader>

      <CardContent className="p-5 max-lg:px-4 max-lg:pb-0 max-lg:pt-2">
        <div className="grid gap-5 lg:grid-cols-2 max-lg:gap-3">
          {/* Left: Arabic text + translation */}
          <div className="space-y-4 max-lg:space-y-2.5">
            <div className="text-center bg-muted/30 rounded-xl p-5 border border-border/50 max-lg:border-[var(--m-line)] max-lg:bg-[var(--m-paper)] max-lg:p-3.5">
              <p
                className={cn(
                  "arabic-text text-foreground leading-loose mb-3 text-[1.45rem] max-lg:mb-1.5 max-lg:text-[21px] max-lg:leading-[1.9] max-lg:text-[var(--m-ink)]",
                  compact && "max-lg:mb-1.5 max-lg:text-[19px] max-lg:leading-[1.9]",
                )}
                style={{ direction: "rtl" }}
              >
                {adhkar.arabicText}
              </p>
              <p className="text-sm text-muted-foreground italic max-lg:text-xs text-left">{adhkar.transliteration}</p>
            </div>
            <p className="text-base leading-relaxed text-foreground max-lg:text-sm">
              {adhkar.swahiliTranslation}
            </p>
          </div>

          {/* Right: meta, benefit, actions */}
          <div className="flex flex-col gap-4 max-lg:gap-2.5">
            <div className="flex flex-wrap gap-3 text-sm text-muted-foreground lg:border-t lg:pt-3 max-lg:text-xs">
              <span><span className="font-medium text-foreground">Mara:</span> {adhkar.count}x</span>
              <span className="hidden sm:inline">•</span>
              <span><span className="font-medium text-foreground">Chanzo:</span> {adhkar.reference}</span>
            </div>

            <div className="bg-muted border border-border rounded-lg p-3 max-lg:border-[var(--m-line)] max-lg:bg-[var(--m-chokaa)] max-lg:p-2.5">
              <p className="text-sm text-muted-foreground leading-relaxed max-lg:text-xs">
                <span className="font-semibold text-primary">Faida: </span>
                {adhkar.benefit}
              </p>
            </div>

            {/* Navigation + Actions */}
            <div className="mt-auto flex flex-col gap-2">
              <div className="grid grid-cols-3 gap-1.5">
                <Button variant="outline" size="sm" onClick={handleBookmark} className="bg-transparent text-xs px-1">
                  {bookmarked ? <BookmarkCheck className="h-3.5 w-3.5 sm:mr-1 text-primary" /> : <Bookmark className="h-3.5 w-3.5 sm:mr-1" />}
                  <span className="hidden sm:inline">Hifadhi</span>
                </Button>
                <CopyActionsSheet
                  trigger={
                    <Button variant="outline" size="sm" disabled={downloading} className="bg-transparent text-xs px-1">
                      <Copy className="h-3.5 w-3.5 sm:mr-1" />
                      <span className="hidden sm:inline">Nakili</span>
                    </Button>
                  }
                  description="Chagua unavyotaka kuhifadhi au kushiriki adhkar hii."
                  onCopy={handleCopy}
                  onDownload={handleDownload}
                  downloading={downloading}
                />
                <Button variant="outline" size="sm" onClick={handleShare} className="bg-transparent text-xs px-1">
                  <Share2 className="h-3.5 w-3.5 sm:mr-1" />
                  <span className="hidden sm:inline">Shiriki</span>
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handlePrev} className="flex-1 gap-1">
                  <ChevronLeft className="h-4 w-4" />
                  Iliyopita
                </Button>
                <Button variant="outline" size="sm" onClick={handleNext} className="flex-1 gap-1">
                  Inayofuata
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Isolated so the once-per-second tick only re-renders this small block —
// not the whole card (icons, Dialog, etc.), which was causing repaint
// artifacts on low-end devices.
function RotationCountdown({ rotateMs, resetKey, label, compact = false }: { rotateMs: number; resetKey: string; label: string; compact?: boolean }) {
  const [timeLeft, setTimeLeft] = useState(rotateMs)
  const isMobileViewport = useIsMobileViewport()

  useEffect(() => {
    if (isMobileViewport !== compact) return
    setTimeLeft(rotateMs)
    const tick = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1000))
    }, 1000)
    return () => clearInterval(tick)
  }, [resetKey, rotateMs, isMobileViewport, compact])

  const progressPct = rotateMs > 0
    ? Math.round(((compact ? timeLeft : rotateMs - timeLeft) / rotateMs) * 100)
    : 0
  const minutesLeft = Math.floor(timeLeft / 60000)
  const secondsLeft = Math.floor((timeLeft % 60000) / 1000)

  return (
    <div className={cn("mt-3 space-y-1", compact && "mt-2 max-lg:px-4")}>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span>{minutesLeft}:{String(secondsLeft).padStart(2, "0")} iliyobaki</span>
      </div>
      <Progress value={progressPct} className="h-1.5" />
    </div>
  )
}
