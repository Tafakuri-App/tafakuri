"use client"

import type { Audio } from "@/lib/types"
import { pauseOtherAudioPlayers, registerAudioPlayer } from "@/lib/media/exclusive-audio"

export interface PlaybackState {
  track: Audio | null
  playing: boolean
  currentTime: number
  duration: number
}

let state: PlaybackState = { track: null, playing: false, currentTime: 0, duration: 0 }
const listeners = new Set<() => void>()
let element: HTMLAudioElement | null = null

function emit() {
  for (const listener of listeners) listener()
}

function setState(patch: Partial<PlaybackState>) {
  state = { ...state, ...patch }
  if ("track" in patch || "playing" in patch) syncMediaSession()
  emit()
}

// Lock-screen / notification controls for the persistent player.
let mediaHandlersBound = false

function bindMediaSessionHandlers() {
  if (mediaHandlersBound || typeof navigator === "undefined" || !("mediaSession" in navigator)) return
  mediaHandlersBound = true
  try {
    navigator.mediaSession.setActionHandler("play", () => {
      if (state.track) void playback.togglePlay(state.track)
    })
    navigator.mediaSession.setActionHandler("pause", () => playback.pause())
    navigator.mediaSession.setActionHandler("seekbackward", () => playback.seek(Math.max(0, state.currentTime - 10)))
    navigator.mediaSession.setActionHandler("seekforward", () => {
      const total = state.duration || state.track?.durationSeconds || 0
      playback.seek(Math.min(total, state.currentTime + 10))
    })
  } catch {
    // Some browsers expose mediaSession but reject individual handlers.
  }
}

function syncMediaSession() {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return
  bindMediaSessionHandlers()
  try {
    const { track, playing } = state
    if (!track) {
      navigator.mediaSession.metadata = null
      navigator.mediaSession.playbackState = "none"
      return
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.author,
      album: "Tafakuri",
      artwork: track.coverUrl ? [{ src: track.coverUrl }] : [],
    })
    navigator.mediaSession.playbackState = playing ? "playing" : "paused"
  } catch {
    // Media Session is progressive enhancement — never block playback.
  }
}

/** One module-level audio element so playback survives navigation between /sauti and /sauti/[id]. */
const pauseSelf = () => element?.pause()

function getEngine(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null
  if (!element) {
    element = new Audio()
    element.preload = "metadata"
    registerAudioPlayer(pauseSelf)
    element.addEventListener("play", () => setState({ playing: true }))
    element.addEventListener("pause", () => setState({ playing: false }))
    element.addEventListener("ended", () => setState({ playing: false }))
    element.addEventListener("timeupdate", () => {
      if (element) setState({ currentTime: element.currentTime })
    })
    element.addEventListener("loadedmetadata", () => {
      if (element && Number.isFinite(element.duration)) setState({ duration: element.duration })
    })
  }
  return element
}

export const playback = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  getSnapshot(): PlaybackState {
    return state
  },
  getServerSnapshot(): PlaybackState {
    return state
  },
  async togglePlay(track: Audio): Promise<void> {
    const player = getEngine()
    if (!player || !track.fileUrl) return

    if (state.track?.id === track.id && state.playing) {
      player.pause()
      return
    }

    if (state.track?.id !== track.id) {
      setState({ track, currentTime: 0, duration: track.durationSeconds || 0 })
      if (player.src !== new URL(track.fileUrl, window.location.href).href) {
        player.src = track.fileUrl
        player.load()
      }
    }

    // Only one audio surface at a time — pause per-ayah recitation if active.
    pauseOtherAudioPlayers(pauseSelf)

    try {
      await player.play()
    } catch {
      // Interrupted by a newer request; playback state follows element events.
    }
  },
  pause(): void {
    getEngine()?.pause()
  },
  /** Pauses and clears the active track (dismisses the global mini card). */
  stop(): void {
    getEngine()?.pause()
    setState({ track: null, playing: false, currentTime: 0, duration: 0 })
  },
  seek(time: number): void {
    const player = getEngine()
    if (!player) return
    player.currentTime = time
    setState({ currentTime: time })
  },
}
