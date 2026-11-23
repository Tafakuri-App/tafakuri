"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Headphones, MoreVertical, Pause, Play } from "lucide-react"
import type { Audio } from "@/lib/types"
import { formatDuration } from "@/lib/utils/duration"
import { useToast } from "@/hooks/use-toast"
import { usePlayback } from "@/hooks/use-playback"
import { playback } from "@/lib/sauti/playback-store"

const FEATURED_TABS = ["Qur'ani", "Mihadhara", "Dua", "Adhkar"]

function categoryKey(value: string) {
  return value.toLocaleLowerCase().replace(/[’']/g, "").trim()
}

function matchesTab(audio: Audio, tab: string) {
  const categories = audio.categories.map(categoryKey)
  if (tab === "Qur'ani") {
    return categories.some((category) => category === "qurani" || category === "quran") || /qur.?an|surat/i.test(audio.title)
  }
  if (tab === "Mihadhara") {
    const isDedicatedType = categories.some((category) => ["qurani", "quran", "dua", "adhkar"].includes(category))
    return categories.includes("mihadhara") || (!isDedicatedType && categories.length > 0)
  }
  return categories.includes(categoryKey(tab))
}

function durationLabel(seconds?: number) {
  return seconds && seconds > 0 ? formatDuration(seconds) : "—:—"
}

export function SautiMobilePlayer({ audios }: { audios: Audio[] }) {
  const { toast } = useToast()
  const { track: playingTrack, playing, currentTime, duration: storeDuration } = usePlayback()
  const dynamicCategories = useMemo(() => [...new Set(audios.flatMap((audio) => audio.categories))], [audios])
  const tabs = useMemo(
    () => [...FEATURED_TABS, ...dynamicCategories.filter((category) => !FEATURED_TABS.some((tab) => categoryKey(tab) === categoryKey(category)))],
    [dynamicCategories],
  )
  const initialTab = FEATURED_TABS.find((tab) => audios.some((audio) => matchesTab(audio, tab))) ?? dynamicCategories[0] ?? FEATURED_TABS[0]
  const [activeTab, setActiveTab] = useState(initialTab)
  const [selectedId, setSelectedId] = useState<string | null>(() => audios.find((audio) => matchesTab(audio, initialTab))?.id ?? audios[0]?.id ?? null)

  const tracks = useMemo(
    () => audios.filter((audio) => matchesTab(audio, activeTab)),
    [audios, activeTab],
  )
  const selectedTrack = tracks.find((audio) => audio.id === selectedId) ?? tracks[0] ?? null
  const cardActive = !!selectedTrack && playingTrack?.id === selectedTrack.id
  const duration = cardActive && storeDuration > 0 ? storeDuration : selectedTrack?.durationSeconds || 0
  const progress = cardActive && duration > 0 ? Math.min(1, currentTime / duration) : 0

  const playTrack = (track: Audio) => {
    if (!track.fileUrl) {
      toast({ title: "Faili la sauti hii halipo bado." })
      return
    }
    void playback.togglePlay(track)
  }

  const chooseTab = (tab: string) => {
    if (playing) playback.pause()
    setActiveTab(tab)
    setSelectedId(audios.find((audio) => matchesTab(audio, tab))?.id ?? null)
  }

  const waveform = Array.from({ length: 46 }, (_, index) => ({
    height: 10 + ((index * 17) % 32),
    played: index / 46 < progress,
  }))

  return (
    <div className="pb-[180px] lg:hidden">
      <header className="star-pattern -mx-4 bg-[#052E27] px-4 pb-[74px] pt-3 text-white">
        <h1 className="font-fraunces text-[30px] font-bold leading-[1.15]">Sauti</h1>
        <p className="mt-1 text-[13.5px] text-[#C9DDD6]">Sikiliza Qur&apos;ani, dua na mihadhara</p>
      </header>

      {selectedTrack ? (
        <section aria-label="Kicheza sauti cha sasa" className="relative z-10 -mt-[56px] rounded-[22px] border border-[#C8A04A]/50 bg-gradient-to-br from-[#0B4A3D] to-[#052E27] p-[18px] text-white shadow-[0_14px_30px_rgba(5,46,39,0.25)]">
          <small className="text-xs font-bold text-[#F3E7C6]">Sikiliza sasa</small>
          <b className="font-fraunces mt-0.5 block text-[22px] leading-tight">{selectedTrack.title}</b>
          <span className="mt-1 block text-[12.5px] text-[#A9C9BF]">{selectedTrack.categories[0] ?? "Sauti"}{duration ? ` · Dakika ${Math.max(1, Math.round(duration / 60))}` : ""}</span>
          <div className="my-3 flex h-11 items-center gap-[3px]" aria-hidden="true">
            {waveform.map((bar, index) => (
              <i key={index} className={`flex-1 rounded-sm ${bar.played ? "bg-[#C8A04A]" : "bg-[#C8A04A]/35"} ${playing && cardActive && bar.played ? "motion-safe:animate-pulse" : ""}`} style={{ height: `${bar.height}px` }} />
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(1, Math.floor(duration))}
            step={1}
            value={Math.min(Math.floor(cardActive ? currentTime : 0), Math.max(1, Math.floor(duration)))}
            onChange={(event) => {
              if (!cardActive) return
              playback.seek(Number(event.currentTarget.value))
            }}
            disabled={!cardActive || !selectedTrack.fileUrl || duration <= 0}
            aria-label={`Tafuta sehemu ya kucheza ${selectedTrack.title}`}
            aria-valuetext={`${formatDuration(Math.floor(cardActive ? currentTime : 0))} kati ya ${durationLabel(duration)}`}
            className="h-8 w-full cursor-pointer accent-[#C8A04A] disabled:cursor-not-allowed disabled:opacity-50"
          />
          <div className="flex items-center justify-between gap-3 text-xs text-[#A9C9BF]">
            <span>{formatDuration(Math.floor(cardActive ? currentTime : 0))}</span>
            <button
              type="button"
              onClick={() => playTrack(selectedTrack)}
              aria-label={playing && cardActive ? "Sitisha sauti" : "Cheza sauti"}
              className="grid h-[54px] w-[54px] shrink-0 place-items-center rounded-full bg-[#C8A04A] text-[#052E27] outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {playing && cardActive ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
            </button>
            <span>{durationLabel(duration)}</span>
          </div>
        </section>
      ) : (
        <section className="relative z-10 -mt-[56px] rounded-[22px] border border-[#C8A04A]/50 bg-gradient-to-br from-[#0B4A3D] to-[#052E27] p-5 text-white">
          <Headphones className="h-8 w-8 text-[#F3E7C6]" />
          <p className="mt-3 text-sm text-[#C9DDD6]">Hakuna sauti zilizopatikana bado.</p>
        </section>
      )}

      <div className="mt-4 flex gap-1 overflow-x-auto rounded-[14px] bg-[var(--m-greygreen)] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Chuja sauti kwa kategoria">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => chooseTab(tab)}
            className={`min-h-10 shrink-0 rounded-[11px] px-3 text-[12px] font-bold ${activeTab === tab ? "bg-white text-[var(--m-pill-ink)] shadow-sm" : "text-muted-foreground"}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <section className="mt-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-fraunces text-[21px] font-bold">Sauti za {activeTab}</h2>
          <span className="text-xs text-muted-foreground">{tracks.length} zinapatikana</span>
        </div>
        <div className="space-y-2">
          {tracks.map((track) => {
            const active = playingTrack?.id === track.id && playing
            return (
              <div key={track.id} className="flex min-h-[66px] items-center gap-2.5 rounded-2xl border border-border bg-[var(--m-surface)] p-2.5">
                <button
                  type="button"
                  onClick={() => playTrack(track)}
                  aria-label={active ? `Sitisha ${track.title}` : `Cheza ${track.title}`}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--m-seamint)] text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {active ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
                </button>
                <button type="button" onClick={() => playTrack(track)} className="min-w-0 flex-1 text-left">
                  <span className="block line-clamp-1 text-[14px] font-bold">{track.title}</span>
                  <span className="block line-clamp-1 text-[11.5px] text-muted-foreground">{track.categories[0] ?? track.author}{track.durationSeconds ? ` · Dakika ${Math.max(1, Math.round(track.durationSeconds / 60))}` : ""}</span>
                </button>
                <span className="shrink-0 text-[11.5px] font-semibold text-primary">{durationLabel(playingTrack?.id === track.id && storeDuration > 0 ? storeDuration : track.durationSeconds)}</span>
                <Link href={`/sauti/${track.id}`} aria-label={`Maelezo ya ${track.title}`} className="grid h-11 w-8 shrink-0 place-items-center text-muted-foreground focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <MoreVertical className="h-4 w-4" />
                </Link>
              </div>
            )
          })}
          {tracks.length === 0 && <p className="rounded-2xl border border-border bg-[var(--m-surface)] px-4 py-8 text-center text-sm text-muted-foreground">Hakuna sauti katika kundi hili bado.</p>}
        </div>
      </section>

      {playing && playingTrack && (
        <div className="fixed inset-x-3 z-40 flex items-center gap-3 rounded-[18px] border border-[#C8A04A]/35 bg-[#052E27] p-2.5 text-white shadow-[0_10px_24px_rgba(5,46,39,0.35)]" style={{ bottom: "calc(92px + env(safe-area-inset-bottom, 0px))" }}>
          <button type="button" onClick={() => void playback.togglePlay(playingTrack)} aria-label="Sitisha sauti" className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full bg-[#C8A04A] text-[#052E27]">
            <Pause className="h-4 w-4 fill-current" />
          </button>
          <Link href={`/sauti/${playingTrack.id}`} className="min-w-0 flex-1">
            <span className="block line-clamp-1 text-[13px] font-bold">{playingTrack.title}</span>
            <span className="block text-[11px] text-[#A9C9BF]">Inacheza · {formatDuration(Math.floor(currentTime))} / {durationLabel(storeDuration || playingTrack.durationSeconds)}</span>
            <span className="mt-1 block h-[3px] rounded-full bg-white/20"><span className="block h-full rounded-full bg-[#C8A04A]" style={{ width: `${Math.round((storeDuration || playingTrack.durationSeconds ? currentTime / (storeDuration || playingTrack.durationSeconds!) : 0) * 100)}%` }} /></span>
          </Link>
        </div>
      )}
    </div>
  )
}
