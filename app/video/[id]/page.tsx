import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { mapVideo } from "@/lib/mappers"
import { VideoActions } from "@/components/video/video-actions"
import { VideoPlayer } from "@/components/video/video-player"
import { VideoMobileDetail } from "@/components/video/video-mobile-detail"
import { VideoDescription } from "@/components/video/video-description"
import { Badge } from "@/components/ui/badge"
import { CategoryBadges } from "@/components/ui/category-badges"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatDuration } from "@/lib/utils/duration"
import { Calendar, ChevronLeft, User, Video as VideoIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

interface Props {
  params: Promise<{ id: string }>
}

export default async function VideoPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: videoRow } = await supabase.from("media_items").select("*").eq("id", id).eq("type", "video").maybeSingle()
  if (!videoRow) notFound()

  const video = mapVideo(videoRow)

  return (
    <div className="container mx-auto max-w-5xl px-4 py-6 max-lg:py-0 max-lg:pt-0">
      {/* Back */}
      <Link href="/video" className="hidden lg:inline-flex">
        <Button variant="ghost" size="sm" className="mb-4 gap-1.5 -ml-2">
          <ChevronLeft className="h-4 w-4" />
          Rudi kwenye Video
        </Button>
      </Link>

      {/* Mobile header — video card sits right beneath it */}
      <div className="star-pattern -mx-4 bg-[#052E27] px-4 pb-[74px] pt-3 text-white lg:hidden">
        <Link href="/video" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-[#C9DDD6] outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]">
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          Video
        </Link>
        <h1 className="font-fraunces mt-1 text-[30px] font-bold leading-[1.15]">Video</h1>
        <p className="mt-1 text-[13.5px] text-[#C9DDD6]">Video za mafundisho ya Kiislamu kwa Kiswahili</p>
      </div>

      {/* Mobile single player card */}
      <div className="lg:hidden">
        <VideoMobileDetail video={video} />
      </div>

      {/* Video info header */}
      <div className="flex flex-col lg:block">
      <Card className="order-2 mb-6 overflow-hidden border-primary/15 max-lg:hidden lg:order-none">
        <CardContent className="p-0">
          <div className="flex flex-col sm:flex-row gap-0">
            {/* Cover */}
            <div className="relative hidden w-full h-48 flex-shrink-0 bg-muted sm:h-auto sm:w-44 lg:block">
              {video.coverUrl ? (
                <Image src={video.coverUrl} alt={video.title} fill className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <VideoIcon className="h-16 w-16 text-muted-foreground/30" />
                </div>
              )}
            </div>
            {/* Meta */}
            <div className="flex-1 space-y-3 p-5 max-lg:p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <CategoryBadges categories={video.categories} className="mb-2" />
                  <h1 className="hidden text-xl font-bold leading-tight md:text-2xl lg:block">{video.title}</h1>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  {video.author}
                </span>
                {video.publishedYear && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {video.publishedYear}
                  </span>
                )}
                {video.durationSeconds && (
                  <span className="flex items-center gap-1.5">
                    <VideoIcon className="h-3.5 w-3.5" />
                    {formatDuration(video.durationSeconds)}
                  </span>
                )}
              </div>
              <VideoDescription description={video.description} />
              <Separator />
              <VideoActions video={video} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Player */}
      <Card className="order-1 mb-4 border-border/50 max-lg:hidden max-lg:overflow-hidden max-lg:rounded-[20px] max-lg:border-[var(--m-line)] max-lg:shadow-[0_8px_22px_rgba(5,46,39,0.1)] lg:order-none">
        <CardHeader className="hidden border-b pb-3 lg:block">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">Kicheza Video</h2>
            <Badge variant="outline" className="text-xs">{video.language}</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 max-lg:p-0">
          {video.fileUrl ? (
            <VideoPlayer fileUrl={video.fileUrl} />
          ) : (
            <div className="py-16 text-center text-muted-foreground max-lg:rounded-[18px] max-lg:bg-gradient-to-br max-lg:from-[#0B5D4B] max-lg:to-[#052E27] max-lg:text-white">
              <VideoIcon className="mx-auto mb-3 h-10 w-10 opacity-30 max-lg:opacity-70" />
              <p className="text-sm">Faili la video hii halipo bado.</p>
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  )
}
