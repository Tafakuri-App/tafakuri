"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Bookmark, BookmarkCheck, Share2, Copy } from "lucide-react"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { shareContentWithFallback, copyToClipboard } from "@/lib/utils/share"
import { cn } from "@/lib/utils"
import type { Dua } from "@/lib/types"

interface DuaCardProps {
  dua: Dua
  showCategory?: boolean
}

export function DuaCard({ dua, showCategory = true }: DuaCardProps) {
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { toast } = useToast()

  const bookmarked = isBookmarked("dua", dua.id)

  const handleBookmark = async () => {
    const wasBookmarked = bookmarked
    const ok = await toggleBookmark("dua", dua.id)
    if (!ok) return
    toast(
      wasBookmarked
        ? { title: "Alama imeondolewa", description: "Dua imeondolewa kwenye alama zako" }
        : { title: "Alama imewekwa", description: "Dua imehifadhiwa kwenye alama zako" },
    )
  }

  const handleShare = async () => {
    const text = `${dua.arabicText}\n\n${dua.swahiliTranslation}\n\n${dua.transliteration ? `(${dua.transliteration})\n\n` : ""}Tukio: ${dua.occasion}${dua.reference ? `\nChanzo: ${dua.reference}` : ""}`

    const result = await shareContentWithFallback("Dua", text)
    if (result === "shared") {
      toast({ title: "Dua imeshirikiwa" })
    } else if (result === "copied") {
      toast({ title: "Dua imenakiliwa", description: "Maandishi yako tayari kushirikiwa." })
    } else if (result === "failed") {
      toast({
        title: "Kushiriki kumeshindikana",
        description: "Tafadhali jaribu tena.",
        variant: "destructive",
      })
    }
  }

  const handleCopy = async () => {
    const text = `${dua.arabicText}\n\n${dua.swahiliTranslation}\n\n${dua.transliteration ? `(${dua.transliteration})\n\n` : ""}Tukio: ${dua.occasion}${dua.reference ? `\nChanzo: ${dua.reference}` : ""}`

    const copied = await copyToClipboard(text)
    if (copied) {
      toast({
        title: "Imenakiliwa",
        description: "Dua imenakiliwa kwenye clipboard",
      })
    } else {
      toast({
        title: "Kunakili kumeshindikana",
        description: "Tafadhali jaribu tena",
        variant: "destructive",
      })
    }
  }

  return (
    <Card className="overflow-hidden border border-primary/10 shadow-sm transition-shadow hover:shadow-md max-lg:gold-bar max-lg:rounded-[20px] max-lg:border-[var(--m-line)] max-lg:shadow-[0_4px_14px_rgba(5,46,39,0.06)]">
      <CardContent className="p-6 max-lg:p-4">
        <div className="mb-4 flex items-center justify-between gap-2 max-lg:mb-3">
          {dua.occasion && (
            <p className="text-sm font-semibold text-primary max-lg:text-[12.5px]">{dua.occasion}</p>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBookmark}
            aria-pressed={bookmarked}
            className={cn(
              "ml-auto h-9 w-9 transition-colors max-lg:grid max-lg:h-11 max-lg:w-11 max-lg:place-items-center max-lg:rounded-full",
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

        <div className="space-y-5 max-lg:space-y-3">
          <p className="arabic-text text-center text-2xl leading-loose text-foreground max-lg:text-[30px] max-lg:leading-[1.9] max-lg:text-[var(--m-ink)]" dir="rtl">{dua.arabicText}</p>

          {dua.transliteration && (
            <p className="text-sm italic text-muted-foreground bg-muted/30 p-3 rounded-lg">{dua.transliteration}</p>
          )}

          <p className="text-base leading-relaxed text-foreground">{dua.swahiliTranslation}</p>
        </div>

        {dua.reference && (
          <div className="mt-5 pt-5 border-t space-y-2">
            <div className="flex items-start gap-2">
              <span className="text-sm font-medium text-muted-foreground min-w-[60px]">Chanzo:</span>
              <span className="text-sm text-foreground">{dua.reference}</span>
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center gap-3 max-lg:gap-2">
          <Button variant="outline" size="sm" onClick={handleCopy} className="flex-1 bg-transparent max-lg:min-h-11 max-lg:rounded-full">
            <Copy className="mr-2 h-4 w-4" />
            Nakili
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare} className="flex-1 bg-transparent max-lg:min-h-11 max-lg:rounded-full">
            <Share2 className="mr-2 h-4 w-4" />
            Shiriki
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
