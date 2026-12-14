"use client"

import { useMemo, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MobileSearchHeader } from "@/components/ui/mobile-search-header"
import { VideoFeaturedCard } from "@/components/video/video-featured-card"
import { VideoGrid } from "@/components/video/video-grid"
import { YoutubeChannelFeaturedCard } from "@/components/video/youtube-channel-featured-card"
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
  // chips below only filter the list inside the grid). The hero tracks the
  // active tab so both tabs open with their first item at the header top.
  const featured = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return videos[0] ?? null
    return (
      videos.find(
        (v) => v.title.toLowerCase().includes(q) || v.author.toLowerCase().includes(q),
      ) ?? null
    )
  }, [videos, search])

  const featuredChannel = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return channels[0] ?? null
    return channels.find((c) => c.name.toLowerCase().includes(q)) ?? null
  }, [channels, search])

  const featuredVideo = tab === "videos" ? featured : null
  const featuredChannelHero = tab === "youtube" ? featuredChannel : null
  const showFeatured = !!(featuredVideo || featuredChannelHero)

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

      {featuredChannelHero && (
        <YoutubeChannelFeaturedCard channel={featuredChannelHero} className="-mt-[56px] mb-3" />
      )}
      {featuredVideo && (
        <VideoFeaturedCard video={featuredVideo} className="-mt-[56px] mb-3" />
      )}

      <Tabs value={tab} onValueChange={setTab} className="mt-3">
        <TabsList className="grid h-11 w-full grid-cols-2 rounded-[14px] bg-[var(--m-greygreen)] p-1">
          <TabsTrigger value="videos" className="rounded-[11px] text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[var(--m-pill-ink)] data-[state=active]:shadow-sm">Video mpya</TabsTrigger>
          <TabsTrigger value="youtube" className="rounded-[11px] text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[var(--m-pill-ink)] data-[state=active]:shadow-sm">Vituo vya YouTube</TabsTrigger>
        </TabsList>
        <TabsContent value="videos" className="mt-3">
          <VideoGrid videos={videos} searchQuery={search} onSearchQueryChange={setSearch} hideMobileSearch mobileExcludeId={featuredVideo?.id ?? null} />
        </TabsContent>
        <TabsContent value="youtube" className="mt-3">
          <YoutubeChannelGrid channels={channels} searchQuery={search} onSearchQueryChange={setSearch} hideMobileSearch excludeId={featuredChannelHero?.id ?? null} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
