"use client"

// Qur'an audio for the Sauti section: the same normalized verse payloads,
// reciter catalogue and reader settings as /quran/[id], but audio-first —
// pick any of the 114 surahs and recite it with the shared ayahPlayer.

import { useCallback, useEffect, useMemo, useState } from "react"
import { ayahPlayer, type AyahPlaybackState, type AyahProgressState } from "@/lib/quran/ayah-player"
import { reciterById, type ReciterOption } from "@/lib/quran/catalog"
import { useAyahChain, useAyahTransport } from "@/hooks/use-ayah-chain"
import { useReaderSettings, type ReaderSettings } from "@/hooks/use-reader-settings"
import type { ReaderVerse } from "@/lib/quran/types"
import type { Surah } from "@/lib/types"

const DEFAULT_SURAHS = 1

export interface QuranAudioController {
  /** Surah rows available to pick from (all 114). */
  surahs: Surah[]
  /** Currently selected surah. */
  surah: Surah | null
  surahId: number
  /** Ayat of the selection with the chosen translation + reciter audio. */
  verses: ReaderVerse[]
  /** True while the current selection is still loading. */
  loading: boolean
  /** True when the last request for the current selection failed. */
  error: boolean
  playback: AyahPlaybackState
  progress: AyahProgressState
  /** Loaded ayah, else the first one — what the transport row drives. */
  currentVerse: ReaderVerse | null
  reciter: ReciterOption | null
  settings: ReaderSettings
  update: (patch: Partial<ReaderSettings>) => void
  selectSurah: (id: number) => void
  togglePlay: (verse?: ReaderVerse) => void
  step: (delta: number) => void
  playSurah: () => void
  /** Seek the loaded ayah to an absolute time (seconds). */
  seek: (seconds: number) => void
  /** Re-run the failed request. */
  retry: () => void
}

interface UseQuranAudioOptions {
  surahs: Surah[]
  /** Only fetch (and only show loading/error) while the surface is on screen. */
  enabled: boolean
}

/**
 * Loads one surah at a time from /api/quran/verses (service-worker cached
 * for offline) and exposes ayah playback. Translation, reciter, speed,
 * repeat and auto-advance come from the shared reader settings, so the
 * Sauti player and the Qur'an reader stay in sync across visits.
 */
export function useQuranAudio({ surahs, enabled }: UseQuranAudioOptions): QuranAudioController {
  const { settings, update } = useReaderSettings()
  const [surahId, setSurahId] = useState(DEFAULT_SURAHS)
  const [verses, setVerses] = useState<ReaderVerse[]>([])

  // Request identity: everything the payload depends on, plus a retry token.
  // Loading/error are *derived* from the loaded/failed keys instead of being
  // set inside the effect, so no state update happens during render setup.
  const [retryToken, setRetryToken] = useState(0)
  const requestKey = `${surahId}:${settings.translationId}:${settings.reciterId}:${retryToken}`
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [failedKey, setFailedKey] = useState<string | null>(null)

  const [playback, setPlayback] = useState<AyahPlaybackState>(() => ayahPlayer.getSnapshot())
  const [progress, setProgress] = useState<AyahProgressState>(() => ayahPlayer.getProgressSnapshot())

  // Track ayah playback (active highlight, play/pause icons, seek bar).
  useEffect(() => {
    const unsubscribe = ayahPlayer.subscribe(() => setPlayback(ayahPlayer.getSnapshot()))
    const unsubscribeProgress = ayahPlayer.subscribeProgress(() =>
      setProgress(ayahPlayer.getProgressSnapshot()),
    )
    return () => {
      unsubscribe()
      unsubscribeProgress()
    }
  }, [])

  // Swap verse data when the selection, translation or reciter changes.
  useEffect(() => {
    if (!enabled) return
    const key = requestKey
    let cancelled = false
    const params = new URLSearchParams({
      chapter: String(surahId),
      translation: String(settings.translationId),
      audio: String(settings.reciterId),
    })
    fetch(`/api/quran/verses?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<{ verses?: ReaderVerse[] }>
      })
      .then((json) => {
        if (cancelled) return
        if (Array.isArray(json.verses) && json.verses.length > 0) {
          setVerses(json.verses)
          setLoadedKey(key)
        } else {
          setFailedKey(key)
        }
      })
      .catch(() => {
        if (!cancelled) setFailedKey(key)
      })
    return () => {
      cancelled = true
    }
  }, [enabled, requestKey, surahId, settings.translationId, settings.reciterId])

  // Never leave recitation playing when the Sauti surface unmounts.
  useEffect(() => () => ayahPlayer.stopIfOwner(), [])

  // Playback speed applies immediately (also stored for future sessions).
  useEffect(() => {
    ayahPlayer.setSpeed(settings.speed)
  }, [settings.speed])

  const loading = enabled && loadedKey !== requestKey && failedKey !== requestKey
  const error = enabled && failedKey === requestKey

  const currentVerse = useMemo(
    () => verses.find((v) => v.id === playback.verseKey) ?? verses[0] ?? null,
    [verses, playback.verseKey],
  )

  useAyahChain({
    verses,
    verseKey: playback.verseKey,
    repeat: settings.repeat,
    autoNext: settings.autoNext,
  })

  const { togglePlay, step, playSurah } = useAyahTransport({ verses, currentVerse })

  const selectSurah = useCallback((id: number) => {
    if (id < 1 || id > 114) return
    ayahPlayer.stopIfOwner()
    setSurahId(id)
  }, [])

  const retry = useCallback(() => setRetryToken((token) => token + 1), [])

  const seek = useCallback((seconds: number) => ayahPlayer.seek(seconds), [])

  return {
    surahs,
    surah: surahs.find((s) => s.id === surahId) ?? null,
    surahId,
    verses,
    loading,
    error,
    playback,
    progress,
    currentVerse,
    reciter: reciterById(settings.reciterId) ?? null,
    settings,
    update,
    selectSurah,
    togglePlay,
    step,
    playSurah,
    seek,
    retry,
  }
}
