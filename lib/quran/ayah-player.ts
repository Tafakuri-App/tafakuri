"use client"

// Module-level per-ayah recitation player: one <audio> element shared by the
// card and mushaf views, with a tiny subscribe store (mirrors the pattern in
// lib/sauti/playback-store.ts). Never fetches audio until play() is called
// (engine element uses preload = "none").

import { pauseOtherAudioPlayers, registerAudioPlayer } from "@/lib/media/exclusive-audio"
import { playback } from "@/lib/sauti/playback-store"

export interface AyahPlaybackState {
  /** Verse key ("2:255") of the ayah loaded in the player, or null. */
  verseKey: string | null
  playing: boolean
}

/** Seek-bar progress — a separate store so 4 Hz time updates only re-render
 * subscribers that actually show a progress bar (the mini-player), not every
 * verse card. `percent` is an integer 0-100 so emits stay cheap. */
export interface AyahProgressState {
  currentTime: number
  duration: number
  percent: number
}

let state: AyahPlaybackState = { verseKey: null, playing: false }
let progress: AyahProgressState = { currentTime: 0, duration: 0, percent: 0 }
const listeners = new Set<() => void>()
const progressListeners = new Set<() => void>()
const endedListeners = new Set<(verseKey: string) => void>()
let element: HTMLAudioElement | null = null
let registered = false
let rate = 1

function emit() {
  for (const listener of listeners) listener()
}

function emitProgress() {
  for (const listener of progressListeners) listener()
}

function setState(patch: Partial<AyahPlaybackState>) {
  state = { ...state, ...patch }
  emit()
}

function setProgress(patch: Partial<AyahProgressState>) {
  progress = { ...progress, ...patch }
  emitProgress()
}

function resetProgress() {
  if (progress.currentTime || progress.duration || progress.percent) {
    progress = { currentTime: 0, duration: 0, percent: 0 }
    emitProgress()
  }
}

function getEngine(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null
  if (!element) {
    element = new Audio()
    element.preload = "none"
    element.addEventListener("play", () => setState({ playing: true }))
    element.addEventListener("pause", () => setState({ playing: false }))
    element.addEventListener("loadedmetadata", () => {
      setProgress({ duration: Number.isFinite(element?.duration) ? (element?.duration ?? 0) : 0 })
    })
    element.addEventListener("timeupdate", () => {
      const el = element
      if (!el || !el.duration) return
      const percent = Math.min(100, Math.max(0, Math.floor((el.currentTime / el.duration) * 100)))
      // Percent-throttled emit: only notify when the rounded bar position moves.
      if (percent !== progress.percent) {
        setProgress({ currentTime: el.currentTime, percent })
      }
    })
    element.addEventListener("ended", () => {
      const key = state.verseKey
      setState({ playing: false })
      resetProgress()
      if (key) for (const listener of endedListeners) listener(key)
    })
    element.addEventListener("error", () => resetProgress())
  }
  if (!registered) {
    registered = true
    registerAudioPlayer(() => element?.pause())
  }
  return element
}

/** Pause whatever the /sauti mini-player is doing before an ayah starts. */
function claimAudioFocus() {
  pauseOtherAudioPlayers(() => element?.pause())
  playback.pause()
}

export const ayahPlayer = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  getSnapshot(): AyahPlaybackState {
    return state
  },
  getServerSnapshot(): AyahPlaybackState {
    return state
  },

  /** Mini-player seek bar: percent-throttled progress, separate subscribers. */
  subscribeProgress(listener: () => void): () => void {
    progressListeners.add(listener)
    return () => {
      progressListeners.delete(listener)
    }
  },
  getProgressSnapshot(): AyahProgressState {
    return progress
  },

  async play(verseKey: string, url: string): Promise<void> {
    const player = getEngine()
    if (!player) return

    if (state.verseKey === verseKey && state.playing) {
      player.pause()
      return
    }

    claimAudioFocus()

    if (state.verseKey !== verseKey) {
      setState({ verseKey })
      if (player.src !== url) {
        player.src = url
        player.load()
      }
    } else if (player.ended) {
      // Replay of the same ayah after "ended" — start from the top.
      player.currentTime = 0
    }

    player.playbackRate = rate

    try {
      await player.play()
    } catch {
      // Autoplay blocked or interrupted — state follows element events.
      setState({ playing: false })
    }
  },

  pause(): void {
    element?.pause()
  },

  /** Playback rate for the reader's speed control (0.75 – 1.5). */
  setSpeed(value: number): void {
    rate = value
    if (element) element.playbackRate = value
  },

  /** Seek the loaded ayah to an absolute time (seconds). */
  seek(seconds: number): void {
    const player = getEngine()
    if (!player || !Number.isFinite(player.duration)) return
    const clamped = Math.min(Math.max(0, seconds), player.duration)
    player.currentTime = clamped
    setProgress({ currentTime: clamped })
  },

  /** Called when the reader unmounts — never leave audio playing unseen. */
  stopIfOwner(): void {
    if (element && !element.paused) element.pause()
    if (state.verseKey) setState({ verseKey: null, playing: false })
    resetProgress()
  },

  /** Fires when an ayah finishes — used for auto-advance to the next ayah. */
  onEnded(listener: (verseKey: string) => void): () => void {
    endedListeners.add(listener)
    return () => {
      endedListeners.delete(listener)
    }
  },
}
