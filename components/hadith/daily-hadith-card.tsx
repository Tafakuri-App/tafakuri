"use client"

import { useCallback, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CategoryBadges } from "@/components/ui/category-badges"
import { Button } from "@/components/ui/button"
import { Bookmark, BookmarkCheck, Share2, Copy, Star } from "lucide-react"
import { CopyActionsSheet } from "@/components/ui/copy-actions-sheet"
import { useBookmarks } from "@/hooks/use-bookmarks"
import { useToast } from "@/hooks/use-toast"
import { shareContent, copyToClipboard } from "@/lib/utils/share"
import { drawShareImage, downloadCanvasAsImage } from "@/lib/utils/share-image"
import type { Hadith } from "@/lib/types"

interface DailyHadithCardProps {
  hadith: Hadith
}

export function DailyHadithCard({ hadith }: DailyHadithCardProps) {
  const { isBookmarked, toggleBookmark } = useBookmarks()
  const { toast } = useToast()
  const [downloading, setDownloading] = useState(false)

  const bookmarked = isBookmarked("hadith", hadith.id)

  const handleBookmark = async () => {
    const wasBookmarked = bookmarked
    const ok = await toggleBookmark("hadith", hadith.id)
    if (!ok) return
    toast(
      wasBookmarked
        ? { title: "Alama imeondolewa", description: "Hadith imeondolewa kwenye alama zako" }
        : { title: "Alama imewekwa", description: "Hadith imehifadhiwa kwenye alama zako" },
    )
  }

  const handleShare = async () => {
    const text = `${hadith.arabicText}\n\n${hadith.swahiliTranslation}\n\nMsimuliaji: ${hadith.narrator}\nChanzo: ${hadith.source}`
    await shareContent("Hadith ya Leo", text)
  }

  const handleCopy = async () => {
    const text = `${hadith.arabicText}\n\n${hadith.swahiliTranslation}\n\nMsimuliaji: ${hadith.narrator}\nChanzo: ${hadith.source}`
    const copied = await copyToClipboard(text)
    if (copied) {
      toast({
        title: "Imenakiliwa",
        description: "Hadith imenakiliwa kwenye clipboard",
      })
    } else {
      toast({
        title: "Kunakili kumeshindikana",
        description: "Tafadhali jaribu tena",
        variant: "destructive",
      })
    }
  }

  const handleDownload = useCallback(async () => {
    setDownloading(true)
    try {
      const canvas = drawShareImage({
        title: "Hadith ya Leo",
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
    <Card className="h-full overflow-hidden border-primary/20 shadow-lg max-lg:gold-bar max-lg:rounded-[20px] max-lg:gap-3 max-lg:py-4 max-lg:border-[#DCE5DE] max-lg:shadow-[0_2px_10px_rgba(5,46,39,0.05)]">
      <CardHeader className="bg-gradient-to-br from-primary/5 to-accent/5 max-lg:bg-transparent max-lg:px-[18px] max-lg:pb-0 max-lg:pt-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <CardTitle className="text-2xl mb-2 max-lg:mb-0 max-lg:flex max-lg:items-center max-lg:gap-1.5 max-lg:text-[12.5px] max-lg:font-bold max-lg:text-primary">
              <Star className="h-3.5 w-3.5 fill-[#C8A04A] text-[#C8A04A] lg:hidden" />
              Hadith ya Leo
            </CardTitle>
            <CardDescription className="text-base max-lg:hidden">
              {new Date().toLocaleDateString("sw-TZ", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </CardDescription>
          </div>
          <CategoryBadges
            categories={hadith.categories}
            className="max-lg:[&>span]:rounded-full max-lg:[&>span]:border-0 max-lg:[&>span]:bg-[#F7ECCF] max-lg:[&>span]:px-2.5 max-lg:[&>span]:text-[11px] max-lg:[&>span]:font-bold max-lg:[&>span]:text-[#7A5C16]"
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col p-6 max-lg:px-[18px] max-lg:pb-[18px] max-lg:pt-3">
        <div className="flex flex-1 flex-col space-y-6 max-lg:space-y-2">
          <div className="space-y-4 max-lg:space-y-1.5">
            <p className="arabic-text text-foreground leading-loose max-lg:mt-2 max-lg:text-[23px] max-lg:leading-[1.95] max-lg:text-[#052E27]">
              {hadith.arabicText}
            </p>
            <p className="text-lg leading-relaxed text-foreground max-lg:text-sm max-lg:leading-relaxed">
              {hadith.swahiliTranslation}
            </p>
          </div>

          <div className="pt-4 border-t max-lg:mt-2 max-lg:border-0 max-lg:pt-1.5">
            <p className="text-sm text-muted-foreground max-lg:text-[11.5px]">
              <span className="font-medium">Msimuliaji:</span> {hadith.narrator}
            </p>
            <p className="text-sm text-muted-foreground max-lg:text-[11.5px]">
              <span className="font-medium">Chanzo:</span> {hadith.source}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-auto max-lg:mt-3 max-lg:flex max-lg:justify-start max-lg:border-t max-lg:border-dashed max-lg:border-[#DCE5DE] max-lg:pt-3">
            <Button variant="outline" size="sm" aria-label={bookmarked ? "Ondoa alama" : "Hifadhi hadith"} onClick={handleBookmark} className="bg-transparent max-lg:rounded-full max-lg:border-0 max-lg:bg-[#F1F4EE] max-lg:text-xs max-lg:font-semibold max-lg:text-primary hover:max-lg:bg-[#E4EBE5] hover:max-lg:text-primary max-lg:min-h-9 max-lg:px-2">
              {bookmarked ? <BookmarkCheck className="h-4 w-4 sm:mr-1.5" /> : <Bookmark className="h-4 w-4 sm:mr-1.5" />}
              <span className="hidden sm:inline max-lg:inline">{bookmarked ? "Imehifadhiwa" : "Hifadhi"}</span>
            </Button>
            <CopyActionsSheet
              trigger={
                <Button variant="outline" size="sm" aria-label="Nakili hadith" disabled={downloading} className="bg-transparent max-lg:rounded-full max-lg:border-0 max-lg:bg-[#F1F4EE] max-lg:text-xs max-lg:font-semibold max-lg:text-primary hover:max-lg:bg-[#E4EBE5] hover:max-lg:text-primary max-lg:min-h-9 max-lg:px-2">
                  <Copy className="h-4 w-4 sm:mr-1.5" />
                  <span className="hidden sm:inline max-lg:inline">Nakili</span>
                </Button>
              }
              description="Chagua unavyotaka kuhifadhi au kushiriki hadithi hii."
              onCopy={handleCopy}
              onDownload={handleDownload}
              downloading={downloading}
            />
            <Button variant="outline" size="sm" aria-label="Shiriki hadith" onClick={handleShare} className="bg-transparent max-lg:rounded-full max-lg:border-0 max-lg:bg-[#F1F4EE] max-lg:text-xs max-lg:font-semibold max-lg:text-primary hover:max-lg:bg-[#E4EBE5] hover:max-lg:text-primary max-lg:min-h-9 max-lg:px-2">
              <Share2 className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline max-lg:inline">Shiriki</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
