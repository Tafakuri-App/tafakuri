import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { mapYoutubeChannel } from "@/lib/mappers"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { CategoryBadges } from "@/components/ui/category-badges"
import { ArrowRight, ChevronLeft, ExternalLink, Youtube } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface Props {
  params: Promise<{ id: string }>
}

function PlaylistEmbed({ playlistId, title }: { playlistId: string; title: string }) {
  return (
    <div className="aspect-video w-full max-lg:bg-black">
      <iframe
        className="h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/videoseries?list=${playlistId}`}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  )
}

function OpenOnYouTubeButton({ watchUrl }: { watchUrl: string }) {
  return (
    <Button variant="outline" size="sm" className="min-h-9 gap-1.5 max-lg:min-h-11 max-lg:rounded-full" asChild>
      <a href={watchUrl} target="_blank" rel="noopener noreferrer">
        <ExternalLink className="h-3.5 w-3.5" />
        Fungua kwenye YouTube
      </a>
    </Button>
  )
}

export default async function YoutubeChannelPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const [{ data: row }, { data: otherRows }] = await Promise.all([
    supabase.from("youtube_channels").select("*").eq("id", id).eq("is_available", true).maybeSingle(),
    supabase.from("youtube_channels").select("*").eq("is_available", true).order("sort_order", { ascending: true }),
  ])
  if (!row) notFound()

  const channel = mapYoutubeChannel(row)
  const otherChannels = (otherRows ?? []).map(mapYoutubeChannel).filter((item) => item.id !== channel.id).slice(0, 6)
  const watchUrl = channel.channelUrl ?? `https://www.youtube.com/playlist?list=${channel.playlistId}`

  return (
    <div className="container mx-auto max-w-5xl px-4 py-6 max-lg:pb-10 max-lg:pt-0">
      {/* Back */}
      <Link href="/video" className="hidden lg:inline-flex">
        <Button variant="ghost" size="sm" className="mb-4 gap-1.5 -ml-2">
          <ChevronLeft className="h-4 w-4" />
          Rudi kwenye Video
        </Button>
      </Link>

      {/* Mobile header */}
      <div className="star-pattern -mx-4 bg-[#052E27] px-4 pb-[74px] pt-3 text-white lg:hidden">
        <Link href="/video" className="tap inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-semibold text-[#C9DDD6] outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]">
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          Video
        </Link>
        <h1 className="font-fraunces mt-2 text-[25px] font-bold leading-tight">{channel.name}</h1>
        <p className="mt-1 text-[13px] text-[#C9DDD6]">{channel.categories[0] ?? "Vituo vya YouTube"}</p>
      </div>

      {/* Desktop layout */}
      <div className="flex flex-col lg:block">
        <Card className="order-2 mb-6 overflow-hidden border-border/50 max-lg:hidden lg:order-none">
          <PlaylistEmbed playlistId={channel.playlistId} title={channel.name} />
        </Card>

        <Card className="order-1 mb-4 border-primary/15 max-lg:hidden lg:order-none">
          <CardContent className="p-5 space-y-3">
            <CategoryBadges categories={channel.categories} />
            <h1 className="text-xl md:text-2xl font-bold leading-tight">{channel.name}</h1>
            <p className="text-sm text-muted-foreground leading-relaxed">{channel.description}</p>
            <OpenOnYouTubeButton watchUrl={watchUrl} />
          </CardContent>
        </Card>
      </div>

      {/* Mobile featured channel card overlaps the header like the other mobile detail pages. */}
      <section className="relative z-10 -mt-[56px] overflow-hidden rounded-[22px] border border-[var(--m-line)] bg-[var(--m-surface)] shadow-[0_12px_28px_rgba(5,46,39,0.14)] lg:hidden">
        <PlaylistEmbed playlistId={channel.playlistId} title={channel.name} />
        <div className="space-y-3 p-4">
          <CategoryBadges categories={channel.categories} />
          <p className="line-clamp-3 text-[13.5px] leading-relaxed text-muted-foreground">{channel.description}</p>
          <OpenOnYouTubeButton watchUrl={watchUrl} />
        </div>
      </section>

      <section className="mt-7" aria-labelledby="other-youtube-channels">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="other-youtube-channels" className="font-fraunces text-[21px] font-bold">Vituo vingine vya YouTube</h2>
          <Link href="/video" className="tap inline-flex min-h-10 items-center gap-1 text-[12px] font-bold text-primary">
            Vyote <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
        {otherChannels.length > 0 ? (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {otherChannels.map((item) => (
              <Link key={item.id} href={`/video/youtube/${item.id}`} className="tap group flex min-w-0 items-center gap-3 rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] p-2.5 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="relative grid h-[68px] w-[88px] flex-none place-items-center overflow-hidden rounded-xl thumb-pattern text-white">
                  {item.coverUrl ? <Image src={item.coverUrl} alt="" fill sizes="88px" className="object-cover" /> : <Youtube aria-hidden="true" className="relative h-7 w-7" />}
                  {item.coverUrl && <Youtube aria-hidden="true" className="relative h-5 w-5 drop-shadow" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block line-clamp-2 text-[13px] font-bold leading-snug">{item.name}</span>
                  <span className="mt-1 block truncate text-[11px] text-muted-foreground">{item.categories[0] ?? "Kituo cha YouTube"}</span>
                </span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 flex-none text-primary transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] px-4 py-4 text-[12.5px] text-muted-foreground">
            Hakuna kituo kingine kwa sasa. <Link href="/video" className="font-bold text-primary">Angalia video zote.</Link>
          </p>
        )}
      </section>
    </div>
  )
}
