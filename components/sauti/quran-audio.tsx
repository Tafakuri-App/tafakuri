"use client"

// Qur'ani audio surface for /sauti: a listen-only player card (surah, current
// ayah position, seek bar, transport, qari + playback settings) plus a
// searchable list of all 114 surahs. No ayah text is rendered here — reading
// the Arabic and its tafsiri is the Qur'an page's job. Both surfaces read
// from the shared useQuranAudio controller so the mobile tab bar and the
// desktop panel drive the same ayahPlayer.

import { useMemo, useState } from "react"
import { Loader2, Pause, Play, RefreshCw, Search, SkipBack, SkipForward } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RECITERS } from "@/lib/quran/catalog"
import { useQuranAudio, type QuranAudioController } from "@/hooks/use-quran-audio"
import type { Surah } from "@/lib/types"

const SPEEDS = [0.75, 1, 1.25, 1.5]
const REPEATS = [1, 3, 5, 0]

const REPEAT_LABELS: Record<number, string> = {
  1: "Rudia 1",
  3: "Rudia 3",
  5: "Rudia 5",
  0: "Bila kikomo",
}

function cycle<T>(values: T[], current: T): T {
  const index = values.indexOf(current)
  return values[(index + 1) % values.length]
}

function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00"
  const minutes = Math.floor(seconds / 60)
  const rest = Math.floor(seconds % 60)
  return `${minutes}:${String(rest).padStart(2, "0")}`
}

const glassPill =
  "flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[#C8A04A]/45 bg-white/10 px-3 text-[12px] font-bold text-[#F3E7C6] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#C8A04A]"

/**
 * The Qur'ani player card — the green/gold "Sikiliza sasa" surface used by
 * both the mobile Sauti tab and the desktop panel.
 */
export function SuraPlayerCard({
  audio,
  className = "",
}: {
  audio: QuranAudioController
  className?: string
}) {
  const { surah, verses, loading, error, playback, progress, currentVerse, reciter, settings, update } = audio
  const activeNumber = currentVerse?.verseNumber ?? null
  const canSeek = progress.duration > 0

  return (
    <section
      aria-label="Kicheza cha Qur'ani"
      className={`rounded-[22px] border border-[#C8A04A]/50 bg-gradient-to-br from-[#0B4A3D] to-[#052E27] p-[18px] text-white shadow-[0_14px_30px_rgba(5,46,39,0.25)] ${className}`}
    >
      {/* Surah title + qari picker — the qari chip drops to its own line on
          very narrow screens so the surah name is never clipped. */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1 basis-[150px]">
          <small className="text-xs font-bold text-[#F3E7C6]">Sikiliza Qur&apos;ani</small>
          <b className="font-fraunces mt-0.5 block truncate text-[22px] leading-tight">
            {surah?.name ?? "Chagua sura"}
          </b>
          <span className="mt-0.5 block truncate text-[12.5px] text-[#A9C9BF]">
            {surah ? `Aya ${surah.numberOfVerses} · ${surah.revelationType}` : "Hakuna sura iliyochaguliwa"}
          </span>
        </div>

        <div className="ml-auto shrink-0">
          <Select
            value={String(settings.reciterId)}
            onValueChange={(value) => update({ reciterId: Number(value) })}
          >
            <SelectTrigger
              className="h-9 w-auto max-w-[170px] gap-1.5 rounded-full border-[#C8A04A]/60 bg-[#C8A04A] px-2.5 text-[12.5px] font-bold text-[#052E27] hover:bg-[#C8A04A]"
              aria-label="Chagua msomaji"
            >
              <span
                aria-hidden="true"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#052E27] text-[10px] font-bold text-[#E4C375]"
              >
                {reciter?.initials ?? "M"}
              </span>
              <SelectValue>{reciter?.short ?? "Msomaji"}</SelectValue>
            </SelectTrigger>
            <SelectContent className="z-[80] max-h-[300px]">
              {RECITERS.map((option) => (
                <SelectItem key={option.id} value={String(option.id)}>
                  <span className="truncate">
                    {option.name}
                    {option.style ? ` · ${option.style}` : ""}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Now playing — Sauti is listen-only, so no ayah text here: reading
          (Arabic + tafsiri) belongs to the Qur'an page, not this tab. The
          block only reports position; the header already names surah + qari. */}
      <div className="mt-2.5 flex min-h-[64px] flex-col justify-center rounded-2xl border border-[#C8A04A]/35 bg-[#052E27]/70 px-3.5 py-2">
        {loading ? (
          <div className="flex items-center justify-center gap-2 text-[13px] text-[#A9C9BF]">
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            Inapakia sura…
          </div>
        ) : error ? (
          <div className="text-center">
            <p className="text-[13px] text-[#C9DDD6]">Sura hii haijawepo mtandaoni sasa hivi.</p>
            <button
              type="button"
              onClick={audio.retry}
              className={`mt-2 ${glassPill}`}
            >
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              Jaribu tena
            </button>
          </div>
        ) : currentVerse ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-baseline gap-2">
              <small className="shrink-0 text-[11.5px] font-bold uppercase tracking-wide text-[#A9C9BF]">
                {playback.playing ? "Sasa inasikilizwa" : "Imesimama"}
              </small>
              <b className="font-fraunces truncate text-[24px] leading-tight text-[#F3E7C6]">
                Aya {activeNumber}
              </b>
            </div>
            <span className="shrink-0 text-[15px] font-bold tabular-nums text-[#E4C375]">
              {activeNumber}/{verses.length}
            </span>
          </div>
        ) : (
          <p className="text-[13px] text-[#A9C9BF]">Bonyeza sura ili kuanza kusikiliza.</p>
        )}
      </div>

      {/* Seek bar */}
      <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-[#A9C9BF]">
        <span className="w-9 shrink-0 tabular-nums">{clock(progress.currentTime)}</span>
        <input
          type="range"
          min={0}
          max={Math.max(1, Math.floor(progress.duration))}
          step={1}
          value={Math.min(Math.floor(progress.currentTime), Math.max(1, Math.floor(progress.duration)))}
          onChange={(event) => audio.seek(Number(event.currentTarget.value))}
          disabled={!canSeek}
          aria-label="Tafuta sehemu ya recitation"
          className="h-6 min-w-0 flex-1 cursor-pointer accent-[#C8A04A] disabled:cursor-not-allowed disabled:opacity-50"
        />
        <span className="w-9 shrink-0 text-right tabular-nums">{clock(progress.duration)}</span>
      </div>

      {/* Transport */}
      <div className="mt-1 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => audio.step(-1)}
          aria-label="Aya iliyotangulia"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/12 text-white outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
        >
          <SkipBack aria-hidden="true" className="h-5 w-5" fill="currentColor" />
        </button>
        <button
          type="button"
          onClick={() => audio.togglePlay()}
          disabled={!currentVerse?.audioUrl}
          aria-label={playback.playing ? "Simamisha recitation" : "Cheza recitation"}
          className="grid h-[54px] w-[54px] shrink-0 place-items-center rounded-full bg-[#C8A04A] text-[#052E27] outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
        >
          {playback.playing ? (
            <Pause aria-hidden="true" className="h-5 w-5" fill="currentColor" />
          ) : (
            <Play aria-hidden="true" className="ml-0.5 h-5 w-5" fill="currentColor" />
          )}
        </button>
        <button
          type="button"
          onClick={() => audio.step(1)}
          aria-label="Aya inayofuata"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/12 text-white outline-none transition-transform duration-150 touch-manipulation active:scale-95 focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
        >
          <SkipForward aria-hidden="true" className="h-5 w-5" fill="currentColor" />
        </button>
      </div>

      {/* Playback settings — same knobs as the Qur'an reader */}
      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#C8A04A]/30 pt-3">
        <button
          type="button"
          onClick={() => update({ speed: cycle(SPEEDS, settings.speed) })}
          aria-label={`Kasi ya kusoma: ${settings.speed}x`}
          className={glassPill}
        >
          Kasi {settings.speed}x
        </button>
        <button
          type="button"
          onClick={() => update({ repeat: cycle(REPEATS, settings.repeat) })}
          aria-label={`Rudia kila aya: ${REPEAT_LABELS[settings.repeat] ?? settings.repeat}`}
          className={glassPill}
        >
          {REPEAT_LABELS[settings.repeat] ?? `Rudia ${settings.repeat}`}
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={settings.autoNext}
          aria-label="Nenda aya inayofuata kiotomatiki"
          onClick={() => update({ autoNext: !settings.autoNext })}
          className={`${glassPill} ${settings.autoNext ? "border-[#C8A04A] bg-[#C8A04A] text-[#052E27]" : "opacity-70"}`}
        >
          Kiotomatiki
        </button>
      </div>
    </section>
  )
}

/** Searchable list of all 114 surahs — tap a row to play it. */
export function SurahList({ audio }: { audio: QuranAudioController }) {
  const [query, setQuery] = useState("")
  const { surahs, surahId, loading, playback, selectSurah } = audio

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return surahs
    return surahs.filter(
      (surah) =>
        surah.name.toLowerCase().includes(needle) ||
        surah.arabicName.includes(query.trim()) ||
        String(surah.id) === needle,
    )
  }, [surahs, query])

  return (
    <div className="rounded-[22px] border border-border bg-[var(--m-surface)] p-3">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tafuta sura..."
          aria-label="Tafuta sura"
          className="h-11 w-full rounded-xl border border-[var(--m-line)] bg-[var(--m-paper)] pl-9 pr-3 text-[14px] text-[var(--m-ink)] outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
      </div>

      <p className="mb-2 mt-3 px-1 text-[12px] font-semibold text-muted-foreground">
        {loading ? "Inapakia…" : `${filtered.length} sura zinapatikana`}
      </p>

      <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-0.5 lg:max-h-[540px]">
        {filtered.map((surah) => {
          const active = surah.id === surahId
          const playing = active && playback.playing
          return (
            <button
              key={surah.id}
              type="button"
              onClick={() => selectSurah(surah.id)}
              aria-current={active ? "true" : undefined}
              className={`flex min-h-[58px] w-full items-center gap-3 rounded-2xl p-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${
                active
                  ? "border-2 border-[#C8A04A] bg-[#FFFBEF] text-[#10261F] dark:text-[#10261F]"
                  : "border border-[var(--m-line)] bg-[var(--m-paper)] text-[var(--m-ink)]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-[13px] font-bold ${
                  active ? "bg-[#C8A04A] text-[#052E27]" : "bg-[var(--m-greygreen)] text-primary"
                }`}
              >
                {surah.id}
              </span>

              <span className="min-w-0 flex-1">
                <b className="block truncate text-[14.5px] font-bold leading-tight">{surah.name}</b>
                <small className="block text-[11.5px] text-[var(--m-ink-soft)]">
                  {surah.numberOfVerses} aya · {surah.revelationType}
                </small>
              </span>

              <span
                dir="rtl"
                aria-hidden="true"
                className="arabic-text hidden shrink-0 text-[19px] leading-none text-[var(--m-ink-soft)] sm:block"
              >
                {surah.arabicName}
              </span>

              <span
                aria-hidden="true"
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                  playing ? "bg-[#C8A04A] text-[#052E27]" : "bg-[var(--m-seamint)] text-primary"
                }`}
              >
                {playing ? (
                  <Pause className="h-4 w-4" fill="currentColor" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
                )}
              </span>
            </button>
          )
        })}

        {filtered.length === 0 && (
          <p className="rounded-2xl border border-[var(--m-line)] px-4 py-8 text-center text-sm text-muted-foreground">
            Hakuna sura inayolingana na &ldquo;{query}&rdquo;.
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * Desktop Qur'ani panel: player card beside the surah list, rendered above
 * the audio library on /sauti.
 */
export function QuranAudioPanel({ surahs }: { surahs: Surah[] }) {
  const audio = useQuranAudio({ surahs, enabled: true })

  return (
    <section aria-label="Sikiliza Qur'ani" className="mb-8">
      <div className="mb-4">
        <h2 className="font-fraunces text-2xl font-bold">Sikiliza Qur&apos;ani</h2>
        <p className="text-sm text-muted-foreground">
          Chagua sura yoyote, badilisha msomaji na usikilize aya kwa aya
        </p>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <SuraPlayerCard audio={audio} />
        <SurahList audio={audio} />
      </div>
    </section>
  )
}
