import { Headphones } from "lucide-react"
import { AudioGrid } from "@/components/sauti/audio-grid"
import { QuranAudioPanel } from "@/components/sauti/quran-audio"
import { SautiMobilePlayer } from "@/components/sauti/sauti-mobile-player"
import { PageHeaderCard } from "@/components/ui/page-header-card"
import { createClient } from "@/lib/supabase/server"
import { mapAudio, mapSurah } from "@/lib/mappers"

export default async function SautiPage() {
  const supabase = await createClient()
  const [{ data: audioRows }, { data: surahRows }] = await Promise.all([
    supabase.from("media_items").select("*").eq("type", "audio").order("created_at", { ascending: false }),
    supabase.from("surahs").select("*").order("id", { ascending: true }),
  ])
  const audios = (audioRows ?? []).map(mapAudio)
  const surahs = (surahRows ?? []).map(mapSurah)

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl max-lg:pt-0">
      <div className="hidden lg:block">
        <PageHeaderCard
          icon={Headphones}
          title="Sauti"
          description="Sikiliza Qur'ani, dua na mihadhara"
          desktopTitle="Mafunzo ya Sauti"
          desktopDescription="Sikiliza, pakua na shiriki mafunzo ya sauti ya Kiislamu kwa Kiswahili"
        />
      </div>

      <div className="lg:hidden">
        <SautiMobilePlayer audios={audios} surahs={surahs} />
      </div>
      <div className="hidden lg:block">
        <QuranAudioPanel surahs={surahs} />
        <AudioGrid audios={audios} />
      </div>
    </div>
  )
}
