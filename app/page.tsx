import Image from "next/image"
import Link from "next/link"
import { DailyHadithCard } from "@/components/hadith/daily-hadith-card"
import { DailyVerseCard } from "@/components/quran/daily-verse-card"
import { HomeHero } from "@/components/home/home-hero"
import { QuickTile, type QuickTileTone } from "@/components/home/quick-tile"
import { FeatureCard } from "@/components/home/feature-card"
import { AdhkarWidget } from "@/components/home/adhkar-widget"
import { TodayDateCard } from "@/components/home/today-date-card"
import { Button } from "@/components/ui/button"
import {
  BookOpen,
  FileText,
  HandHeart,
  Headphones,
  Library,
  Scroll,
  Sparkles,
  Video,
  ArrowRight,
  Newspaper,
  type LucideIcon,
} from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { mapArticle, mapHadith, mapQuranVerse, mapRotationSettings } from "@/lib/mappers"
import { ArticleCard } from "@/components/articles/article-card"
import { DEFAULT_ROTATION_SETTINGS, getContentSlotIndex, getPrayerOffsets } from "@/lib/utils/rotation"
import { getActiveOccasionItemIds, pickRotatingId } from "@/lib/utils/occasions"
import { getOccasionCards } from "@/lib/utils/upcoming-occasions"
import { OccasionCards } from "@/components/home/occasion-cards"
import type { ReactNode } from "react"

// App-style quick access — one tinted tile per destination, matching the
// bottom nav's destinations plus the media and reading sections.
const quickTiles: Array<{ title: string; description: string; icon: LucideIcon; href: string; tone: QuickTileTone }> = [
  { title: "Qur'ani", description: "Sura, aya na tafsiri", icon: BookOpen, href: "/quran", tone: "emerald" },
  { title: "Hadith", description: "Mafundisho ya Mtume (S.A.W)", icon: Scroll, href: "/hadith", tone: "amber" },
  { title: "Dua", description: "Dua za kila hali", icon: HandHeart, href: "/dua", tone: "rose" },
  { title: "Adhkar", description: "Asubuhi, jioni na zaidi", icon: Sparkles, href: "/adhkar", tone: "violet" },
  { title: "Vitabu", description: "Soma na pakua vitabu", icon: Library, href: "/vitabu", tone: "indigo" },
  { title: "Sauti", description: "Kusikiliza kwa sauti", icon: Headphones, href: "/sauti", tone: "sky" },
  { title: "Video", description: "Mafunzo kwa video", icon: Video, href: "/video", tone: "red" },
  { title: "Makala", description: "Soma makala mpya", icon: FileText, href: "/articles", tone: "teal" },
]

/** Mockup-style section heading: Fraunces display + trailing action link. */
function MobileSectionHead({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between">
      <h2 className="font-fraunces text-[21px] font-bold">{title}</h2>
      {action}
    </div>
  )
}

export default async function HomePage() {
  const supabase = await createClient()

  const { data: rotationRow } = await supabase.from("rotation_settings").select("*").eq("id", 1).single()
  const rotationSettings = rotationRow ? mapRotationSettings(rotationRow) : DEFAULT_ROTATION_SETTINGS
  const contentSlot = getContentSlotIndex(rotationSettings)

  const [{ data: hadithRow }, { data: verseRow }, { data: articleRows }, hadithOccasion, verseOccasion, occasionCards] = await Promise.all([
    supabase.rpc("get_daily_hadith", { p_slot: contentSlot }),
    supabase.rpc("get_daily_verse", { p_slot: contentSlot }),
    supabase.from("articles").select("*").order("created_at", { ascending: false }).order("published_date", { ascending: false }).limit(3),
    getActiveOccasionItemIds(supabase, "hadith"),
    getActiveOccasionItemIds(supabase, "quran_verse"),
    // Occasions are an optional home-page section: never let them take the
    // whole page down if the fetch fails.
    getOccasionCards(supabase, rotationSettings.hijriOffsetDays).catch(() => []),
  ])

  let dailyHadith = hadithRow ? mapHadith(hadithRow) : null
  if (hadithOccasion) {
    const pickId = pickRotatingId(hadithOccasion.itemIds, contentSlot)
    const { data: occasionHadith } = await supabase.from("hadiths").select("*").eq("id", pickId).maybeSingle()
    if (occasionHadith) dailyHadith = mapHadith(occasionHadith)
  }

  let dailyVerse = verseRow ? mapQuranVerse(verseRow) : null
  if (verseOccasion) {
    const pickId = pickRotatingId(verseOccasion.itemIds, contentSlot)
    const { data: occasionVerse } = await supabase.from("quran_verses").select("*").eq("id", pickId).maybeSingle()
    if (occasionVerse) dailyVerse = mapQuranVerse(occasionVerse)
  }

  const latestArticles = (articleRows ?? []).map(mapArticle)

  let dailySurahName: string | undefined
  if (dailyVerse) {
    const { data: surahRow } = await supabase
      .from("surahs")
      .select("name")
      .eq("id", dailyVerse.surahNumber)
      .single()
    dailySurahName = surahRow?.name
  }

  const prayerOffsets = getPrayerOffsets(rotationSettings)

  return (
    <>
      {/* ===================== MOBILE (lg-) ===================== */}
      <div className="lg:hidden">
        {/* Full-bleed night-green hero (mockup: date chips + CTAs; the
            Aya arch card below overlaps its bottom edge) */}
        <HomeHero hijriOffsetDays={rotationSettings.hijriOffsetDays} />

        <div className="container mx-auto px-4">
          {/* Aya stays fixed at the top; only the rotating Adhkar card follows it. */}
          <section aria-label="Tafakuri ya Leo" className="relative z-10 -mt-[56px]">
            {dailyVerse && <DailyVerseCard verse={dailyVerse} surahName={dailySurahName} />}
            <div className="mt-3">
              <AdhkarWidget rotationSettings={rotationSettings} compact />
            </div>
          </section>

          {/* Matukio Maalum — Ijumaa / Ramadhani / Eid event cards */}
          <OccasionCards cards={occasionCards} />

          {/* Gundua — 2-column white tiles (mockup) */}
          <section aria-label="Gundua" className="mt-7">
            <MobileSectionHead title="Gundua" />
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {quickTiles.map((tile) => (
                <QuickTile key={tile.href} {...tile} />
              ))}
            </div>
          </section>

          {/* Latest articles */}
          <section aria-label="Makala za hivi karibuni" className="mt-8">
            <MobileSectionHead
              title="Makala Mpya"
              action={
                <Link href="/articles" className="text-[12.5px] font-bold text-primary">
                  Zote
                </Link>
              }
            />
            <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {latestArticles.map((article) => (
                <Link key={article.id} href={`/articles/${article.id}`} className="w-[250px] shrink-0 snap-start overflow-hidden rounded-[18px] border border-border bg-[var(--m-surface)] outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <div className="relative flex h-[112px] items-end bg-gradient-to-br from-[#0B5D4B] to-[#052E27] p-2.5 star-pattern">
                    {article.imageUrl && <Image src={article.imageUrl} alt="" fill sizes="250px" unoptimized className="object-cover" />}
                    {article.categories[0] && <span className="relative rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-primary">{article.categories[0]}</span>}
                  </div>
                  <div className="p-3.5">
                    <span className="line-clamp-2 block text-[14.5px] font-bold leading-snug">{article.title}</span>
                    <span className="mt-1.5 block text-[11.5px] text-muted-foreground">Dakika {Math.max(1, Math.ceil(article.content.trim().split(/\s+/).length / 200))} za kusoma</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* ===================== DESKTOP (lg+) — unchanged ===================== */}
      <div className="container mx-auto py-6 px-4 space-y-8 hidden lg:block">
        {/* Welcome banner + today's date */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10 p-6 md:p-8 flex flex-col justify-center">
            <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
            <div className="absolute -left-8 -bottom-10 h-36 w-36 rounded-full bg-accent/10 blur-3xl pointer-events-none" />

            <div className="relative flex items-center gap-4 mb-3">
              <div className="flex h-16 w-16 md:h-20 md:w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-md ring-1 ring-primary/20 bg-primary p-2.5">
                <Image src="/tafakuri-ui-pack/assets/tafakuri-logo-icon.png" alt="Tafakuri" width={80} height={80} className="h-full w-full object-contain" priority />
              </div>
              <div>
                <h1 className="text-2xl md:text-4xl font-bold tracking-tight">Karibu Tafakuri</h1>
                <p className="text-sm md:text-base text-muted-foreground mt-1 max-w-md">
                  Jifunze Qur&apos;ani, Hadith, Dua na maarifa mengine ya Kiislamu kwa Kiswahili
                </p>
              </div>
            </div>

            <div className="relative flex flex-wrap gap-3 mt-2">
              <Link href="/quran">
                <Button size="lg" className="gap-2">
                  Anza Kusoma Qur&apos;ani
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/articles">
                <Button size="lg" variant="outline" className="gap-2 bg-background/60">
                  <Newspaper className="h-4 w-4" />
                  Soma Makala
                </Button>
              </Link>
            </div>
          </div>
          <TodayDateCard hijriOffsetDays={rotationSettings.hijriOffsetDays} prayerOffsets={prayerOffsets} />
        </div>

        {/* Tafakuri ya Leo — daily hadith, adhkar, verse are the first interactive content */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold">Tafakuri ya Leo</h2>
          </div>
          <div className="space-y-6">
            <AdhkarWidget rotationSettings={rotationSettings} />
            <div className="grid gap-6 lg:grid-cols-2">
              {dailyVerse && <DailyVerseCard verse={dailyVerse} surahName={dailySurahName} />}
              {dailyHadith && <DailyHadithCard hadith={dailyHadith} />}
            </div>
          </div>
        </div>

        {/* Feature Cards */}
        <div>
          <h2 className="text-xl font-bold mb-4">Vifungu</h2>
          <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            <FeatureCard
              title="Qur'ani Tukufu"
              description="Soma na jifunze Qur'ani kwa Kiswahili"
              icon={BookOpen}
              href="/quran"
              gradient="bg-gradient-to-r from-primary to-primary/60"
            />
            <FeatureCard
              title="Hadith"
              description="Mafundisho ya Mtume Muhammad (S.A.W)"
              icon={Scroll}
              href="/hadith"
              gradient="bg-gradient-to-r from-accent to-accent/60"
            />
            <FeatureCard
              title="Dua"
              description="Dua za kila siku kwa kila hali"
              icon={HandHeart}
              href="/dua"
              gradient="bg-gradient-to-r from-chart-2 to-chart-2/60"
            />
            <FeatureCard
              title="Adhkar"
              description="Adhkar za asubuhi, jioni na zaidi"
              icon={Sparkles}
              href="/adhkar"
              gradient="bg-gradient-to-r from-chart-5 to-chart-5/60"
            />
            <FeatureCard
              title="Vitabu"
              description="Soma na pakua vitabu vya Kiislamu"
              icon={Library}
              href="/vitabu"
              gradient="bg-gradient-to-r from-chart-4 to-chart-4/60"
            />
            <FeatureCard
              title="Makala"
              description="Makala za Kiislamu kwa Kiswahili"
              icon={FileText}
              href="/articles"
              gradient="bg-gradient-to-r from-chart-3 to-chart-3/60"
            />
          </div>
        </div>

        {/* Latest Articles */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Newspaper className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold">Makala za Hivi Karibuni</h2>
            </div>
            <Link href="/articles">
              <Button variant="ghost" size="sm" className="gap-1.5 text-primary hover:text-primary">
                Zote
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {latestArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
