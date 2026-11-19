import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { mapAudio } from "@/lib/mappers"
import { AudioActions } from "@/components/sauti/audio-actions"
import { AudioPlayer } from "@/components/sauti/audio-player"
import { SautiMobileDetail } from "@/components/sauti/sauti-mobile-detail"
import { Badge } from "@/components/ui/badge"
import { CategoryBadges } from "@/components/ui/category-badges"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatDuration } from "@/lib/utils/duration"
import { Calendar, ChevronLeft, Headphones, User } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

interface Props {
  params: Promise<{ id: string }>
}

export default async function AudioPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: audioRow } = await supabase.from("media_items").select("*").eq("id", id).eq("type", "audio").maybeSingle()
  if (!audioRow) notFound()

  const audio = mapAudio(audioRow)

  return (
    <div className="container mx-auto max-w-5xl px-4 py-6 max-lg:py-0 max-lg:pt-0">
      {/* Back */}
      <Link href="/sauti" className="hidden lg:inline-flex">
        <Button variant="ghost" size="sm" className="mb-4 gap-1.5 -ml-2">
          <ChevronLeft className="h-4 w-4" />
          Rudi kwenye Sauti
        </Button>
      </Link>

      <div className="star-pattern -mx-4 mb-4 bg-[#052E27] px-4 pb-5 pt-3 text-white lg:hidden">
        <Link href="/sauti" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-[#C9DDD6] outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]">
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          Sauti
        </Link>
        <h1 className="font-fraunces mt-2 text-[25px] font-bold leading-tight">{audio.title}</h1>
        <p className="mt-1 text-[13px] text-[#C9DDD6]">{audio.categories[0] ?? "Sauti"}{audio.durationSeconds ? ` · ${formatDuration(audio.durationSeconds)}` : ""}</p>
      </div>

      <div className="lg:hidden">
        <SautiMobileDetail audio={audio} />
      </div>

      {/* Audio info header */}
      <div className="flex flex-col lg:block">
      <Card className="order-2 mb-6 overflow-hidden border-primary/15 max-lg:hidden lg:order-none">
        <CardContent className="p-0">
          <div className="flex flex-col sm:flex-row gap-0">
            {/* Cover */}
            <div className="relative hidden w-full h-48 flex-shrink-0 bg-muted sm:h-auto sm:w-44 lg:block">
              {audio.coverUrl ? (
                <Image src={audio.coverUrl} alt={audio.title} fill className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Headphones className="h-16 w-16 text-muted-foreground/30" />
                </div>
              )}
            </div>
            {/* Meta */}
            <div className="flex-1 space-y-3 p-5 max-lg:p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <CategoryBadges categories={audio.categories} className="mb-2" />
                  <h1 className="hidden text-xl font-bold leading-tight md:text-2xl lg:block">{audio.title}</h1>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  {audio.author}
                </span>
                {audio.publishedYear && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {audio.publishedYear}
                  </span>
                )}
                {audio.durationSeconds && (
                  <span className="flex items-center gap-1.5">
                    <Headphones className="h-3.5 w-3.5" />
                    {formatDuration(audio.durationSeconds)}
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{audio.description}</p>
              <Separator />
              <AudioActions audio={audio} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Player */}
      <Card className="order-1 mb-4 border-border/50 max-lg:hidden max-lg:overflow-hidden max-lg:rounded-[22px] max-lg:border-[#C8A04A]/50 max-lg:bg-gradient-to-br max-lg:from-[#0B4A3D] max-lg:to-[#052E27] lg:order-none">
        <CardHeader className="border-b pb-3 max-lg:border-[#C8A04A]/20 max-lg:px-4 max-lg:pb-2 max-lg:pt-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base max-lg:text-sm max-lg:text-[#F3E7C6]">
              <span className="hidden lg:inline">Kicheza Sauti</span>
              <span className="lg:hidden">Sikiliza sasa</span>
            </h2>
            <Badge variant="outline" className="text-xs max-lg:border-[#C8A04A]/35 max-lg:text-[#F3E7C6]">{audio.language}</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 max-lg:p-4">
          {audio.fileUrl ? (
            <AudioPlayer fileUrl={audio.fileUrl} />
          ) : (
            <div className="py-16 text-center text-muted-foreground max-lg:rounded-2xl max-lg:bg-white/[0.06] max-lg:py-10 max-lg:text-[#C9DDD6]">
              <Headphones className="mx-auto mb-3 h-10 w-10 opacity-60" />
              <p className="text-sm">Faili la sauti hii halipo bado.</p>
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  )
}
