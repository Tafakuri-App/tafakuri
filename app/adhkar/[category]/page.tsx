import { AdhkarCard } from "@/components/adhkar/adhkar-card"
import { createClient } from "@/lib/supabase/server"
import { mapAdhkar } from "@/lib/mappers"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

interface AdhkarCategoryPageProps {
  params: Promise<{ category: string }>
}

export default async function AdhkarCategoryPage({ params }: AdhkarCategoryPageProps) {
  const { category } = await params
  const decodedCategory = decodeURIComponent(category)

  const supabase = await createClient()
  const query = supabase.from("adhkar").select("*")
  const isDailySlot = decodedCategory === "Asubuhi" || decodedCategory === "Jioni"
  const slot = decodedCategory === "Asubuhi" ? "asubuhi" : "jioni"
  const { data: adhkarRows } = await (isDailySlot
    ? query.eq("slot", slot)
    : query.contains("categories", [decodedCategory])
  ).order("sort_order", { ascending: true })
  const categoryAdhkar = (adhkarRows ?? []).map(mapAdhkar)

  if (categoryAdhkar.length === 0) {
    notFound()
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 max-lg:py-0 max-lg:pt-0">
      <div className="star-pattern -mx-4 mb-5 bg-[#052E27] px-4 pb-5 pt-3 text-white lg:hidden">
        <Link href="/adhkar" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-[#C9DDD6] outline-none focus-visible:ring-2 focus-visible:ring-[#C8A04A]">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Adhkar
        </Link>
        <h1 className="font-fraunces mt-2 text-[30px] font-bold leading-tight">Adhkar za {decodedCategory}</h1>
        <p className="mt-1 text-[13px] text-[#C9DDD6]">{categoryAdhkar.length} adhkar · Gusa kuhesabu marudio</p>
      </div>

      <div className="mb-8 hidden lg:block">
        <Link href="/adhkar">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Rudi kwenye Makusanyo
          </Button>
        </Link>
        <h1 className="text-3xl md:text-4xl font-bold text-foreground">{decodedCategory}</h1>
        <p className="text-muted-foreground mt-2">{categoryAdhkar.length} Adhkar</p>
      </div>

      <div className="space-y-6 max-lg:space-y-3 max-lg:pb-8">
        {categoryAdhkar.map((adhkar) => (
          <AdhkarCard key={adhkar.id} adhkar={adhkar} />
        ))}
      </div>
    </div>
  )
}
