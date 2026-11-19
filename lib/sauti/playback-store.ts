"use client"

import type { Audio } from "@/lib/types"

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
  emit()
}

/** One module-level audio element so playback survives navigation between /sauti and /sauti/[id]. */
function getEngine(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null
  if (!element) {
    element = new Audio()
    element.preload = "metadata"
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

    try {
      await player.play()
    } catch {
      // Interrupted by a newer request; playback state follows element events.
    }
  },
  pause(): void {
    getEngine()?.pause()
  },
  seek(time: number): void {
    const player = getEngine()
    if (!player) return
    player.currentTime = time
    setState({ currentTime: time })
  },
}
