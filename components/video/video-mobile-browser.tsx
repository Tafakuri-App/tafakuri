"use client"

import { useMemo, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MobileSearchHeader } from "@/components/ui/mobile-search-header"
import { VideoFeaturedCard } from "@/components/video/video-featured-card"
import { VideoGrid } from "@/components/video/video-grid"
import { YoutubeChannelGrid } from "@/components/video/youtube-channel-grid"
import type { Video, YoutubeChannel } from "@/lib/types"

interface VideoMobileBrowserProps {
  videos: Video[]
  channels: YoutubeChannel[]
}

export function VideoMobileBrowser({ videos, channels }: VideoMobileBrowserProps) {
  const [search, setSearch] = useState("")
  const [tab, setTab] = useState("youtube")

  // Mockup ".vf" hero card: overlaps the header, follows the search (category
  // chips below only filter the list inside the grid).
  const featured = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return videos[0] ?? null
    return (
      videos.find(
        (v) => v.title.toLowerCase().includes(q) || v.author.toLowerCase().includes(q),
      ) ?? null
    )
  }, [videos, search])

  // The hero is the page's featured card, not tab content — keep it on
  // first load even though the YouTube tab is now the default.
  const showFeatured = !!featured

  return (
    <div className="lg:hidden">
      <MobileSearchHeader
        title="Video"
        description="Video za mafundisho ya Kiislamu kwa Kiswahili"
        value={search}
        onValueChange={setSearch}
        label="Tafuta video au kituo"
        placeholder="Tafuta video au kituo..."
        overlap={showFeatured}
      />

      {showFeatured && featured && (
        <VideoFeaturedCard video={featured} className="-mt-[56px] mb-3" />
      )}

      <Tabs value={tab} onValueChange={setTab} className="mt-3">
        <TabsList className="grid h-11 w-full grid-cols-2 rounded-[14px] bg-[var(--m-greygreen)] p-1">
          <TabsTrigger value="videos" className="rounded-[11px] text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[var(--m-pill-ink)] data-[state=active]:shadow-sm">Video mpya</TabsTrigger>
          <TabsTrigger value="youtube" className="rounded-[11px] text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[var(--m-pill-ink)] data-[state=active]:shadow-sm">Vituo vya YouTube</TabsTrigger>
        </TabsList>
        <TabsContent value="videos" className="mt-3">
          <VideoGrid videos={videos} searchQuery={search} onSearchQueryChange={setSearch} hideMobileSearch mobileExcludeId={featured?.id ?? null} />
        </TabsContent>
        <TabsContent value="youtube" className="mt-3">
          <YoutubeChannelGrid channels={channels} searchQuery={search} onSearchQueryChange={setSearch} hideMobileSearch />
        </TabsContent>
      </Tabs>
    </div>
  )
}
