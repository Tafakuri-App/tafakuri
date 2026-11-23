import { CollectionCard } from "@/components/dua/collection-card"
import { DuaMobileBrowser } from "@/components/dua/dua-mobile-browser"
import { PageHeaderCard } from "@/components/ui/page-header-card"
import { createClient } from "@/lib/supabase/server"
import { mapDua, mapRotationSettings } from "@/lib/mappers"
import { DEFAULT_ROTATION_SETTINGS, getContentSlotIndex } from "@/lib/utils/rotation"
import { getDayOfYear } from "@/lib/utils/occasions"
import { HandHeart } from "lucide-react"

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  "Kila Siku": "Dua za matendo ya kila siku",
  "Kuanza Jambo": "Dua za kuanza shughuli mbalimbali",
  "Shukrani": "Dua za kushukuru neema za Allah",
  "Qurani": "Dua zilizotoka moja kwa moja Qur'ani Tukufu",
  "Elimu": "Dua za kutafuta elimu na busara",
  "Faraja": "Dua za wakati wa msiba na hali ngumu",
  "Afya": "Dua za afya na kinga dhidi ya magonjwa",
  "Chakula": "Dua za kabla na baada ya chakula",
  "Safari": "Dua za kusafiri na kurudi salama",
  "Imani": "Dua za kuimarisha imani",
  "Familia": "Dua za familia na watoto",
}

export default async function DuaPage() {
  const supabase = await createClient()
  const [{ data: duaRows }, { data: rotationRow }] = await Promise.all([
    supabase.from("duas").select("*"),
    supabase.from("rotation_settings").select("*").eq("id", 1).single(),
  ])
  const duas = (duaRows ?? []).map(mapDua)

  // Daily featured dua — same (day*5 + slot) rotation as the daily hadith/verse.
  const rotationSettings = rotationRow ? mapRotationSettings(rotationRow) : DEFAULT_ROTATION_SETTINGS
  const contentSlot = getContentSlotIndex(rotationSettings)
  const featuredIndex = duas.length > 0 ? (getDayOfYear() * 5 + contentSlot) % duas.length : 0

  const duasByCategory = duas.reduce(
    (acc, dua) => {
      for (const category of dua.categories) {
        if (!acc[category]) acc[category] = []
        acc[category].push(dua)
      }
      return acc
    },
    {} as Record<string, typeof duas>,
  )

  const collections = Object.keys(duasByCategory)
    .sort()
    .map((category) => ({
      category,
      title: category,
      description: CATEGORY_DESCRIPTIONS[category] ?? "Dua kutoka kwa Mtume Muhammad ﷺ",
      duaCount: duasByCategory[category].length,
    }))

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl max-lg:pt-0">
      <div className="hidden lg:block">
        <PageHeaderCard
          icon={HandHeart}
          title="Dua"
          description="Dua za kila siku kwa kila hali"
          desktopTitle="Dhikr & Du'a"
          desktopDescription="Makusanyo ya dua na adhkar zilizopangwa kwa ajili yako"
        />
      </div>

      <DuaMobileBrowser
        duas={duas}
        categories={collections.map(({ category, duaCount }) => ({ name: category, count: duaCount }))}
        featuredIndex={featuredIndex}
      />

      <div className="hidden lg:block">
        {collections.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {collections.map((collection) => (
              <CollectionCard
                key={collection.category}
                title={collection.title}
                description={collection.description}
                category={collection.category}
                duaCount={collection.duaCount}
              />
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">Hakuna dua zilizopatikana kwa sasa.</p>
        )}
      </div>
    </div>
  )
}
