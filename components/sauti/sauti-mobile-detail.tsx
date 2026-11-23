"use client"

import { Headphones, Pause, Play } from "lucide-react"
import type { Audio } from "@/lib/types"
import { formatDuration } from "@/lib/utils/duration"
import { useToast } from "@/hooks/use-toast"
import { usePlayback } from "@/hooks/use-playback"
import { playback } from "@/lib/sauti/playback-store"
import { AudioActions } from "@/components/sauti/audio-actions"

function durationLabel(seconds?: number) {
  return seconds && seconds > 0 ? formatDuration(seconds) : "—:—"
}

/** Mobile-only detail card: one card with the player (live waveform) plus meta and actions. */
export function SautiMobileDetail({ audio }: { audio: Audio }) {
  const { toast } = useToast()
  const { track: playingTrack, playing, currentTime, duration: storeDuration } = usePlayback()
  const active = playingTrack?.id === audio.id
  const duration = active && storeDuration > 0 ? storeDuration : audio.durationSeconds || 0
  const progress = active && duration > 0 ? Math.min(1, currentTime / duration) : 0

  const toggle = () => {
    if (!audio.fileUrl) {
      toast({ title: "Faili la sauti hii halipo bado." })
      return
    }
    void playback.togglePlay(audio)
  }

  const waveform = Array.from({ length: 46 }, (_, index) => ({
    height: 10 + ((index * 17) % 32),
    played: index / 46 < progress,
  }))

  return (
    <section className="overflow-hidden rounded-[22px] border border-[#C8A04A]/50 bg-[var(--m-surface)] shadow-[0_14px_30px_rgba(5,46,39,0.15)]">
      <div className="bg-gradient-to-br from-[#0B4A3D] to-[#052E27] p-[18px] text-white">
        <small className="text-xs font-bold text-[#F3E7C6]">Sikiliza sasa</small>
        <h2 className="font-fraunces mt-0.5 text-[22px] font-bold leading-tight">{audio.title}</h2>
        <span className="mt-1 block text-[12.5px] text-[#A9C9BF]">{audio.categories[0] ?? "Sauti"}{duration ? ` · ${durationLabel(duration)}` : ""}</span>

        {audio.fileUrl ? (
          <>
            <div className="my-3 flex h-11 items-center gap-[3px]" aria-hidden="true">
              {waveform.map((bar, index) => (
                <i key={index} className={`flex-1 rounded-sm ${bar.played ? "bg-[#C8A04A]" : "bg-[#C8A04A]/35"} ${playing && active && bar.played ? "motion-safe:animate-pulse" : ""}`} style={{ height: `${bar.height}px` }} />
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.floor(duration))}
              step={1}
              value={Math.min(Math.floor(active ? currentTime : 0), Math.max(1, Math.floor(duration)))}
              onChange={(event) => {
                if (!active) return
                playback.seek(Number(event.currentTarget.value))
              }}
              disabled={!active || duration <= 0}
              aria-label={`Tafuta sehemu ya kucheza ${audio.title}`}
              aria-valuetext={`${formatDuration(Math.floor(active ? currentTime : 0))} kati ya ${durationLabel(duration)}`}
              className="h-8 w-full cursor-pointer accent-[#C8A04A] disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div className="flex items-center justify-between gap-3 text-xs text-[#A9C9BF]">
              <span>{formatDuration(Math.floor(active ? currentTime : 0))}</span>
              <button
                type="button"
                onClick={toggle}
                aria-label={playing && active ? "Sitisha sauti" : "Cheza sauti"}
                className="grid h-[54px] w-[54px] shrink-0 place-items-center rounded-full bg-[#C8A04A] text-[#052E27] outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {playing && active ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
              </button>
              <span>{durationLabel(duration)}</span>
            </div>
          </>
        ) : (
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-white/[0.06] px-4 py-4">
            <Headphones className="h-7 w-7 text-[#F3E7C6]" />
            <p className="text-sm text-[#C9DDD6]">Faili la sauti hii halipo bado.</p>
          </div>
        )}
      </div>

      <div className="space-y-3 p-4">
        {audio.description && <p className="text-[13.5px] leading-relaxed text-muted-foreground">{audio.description}</p>}
        <AudioActions audio={audio} />
      </div>
    </section>
  )
}
