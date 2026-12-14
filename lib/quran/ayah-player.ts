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

let state: AyahPlaybackState = { verseKey: null, playing: false }
const listeners = new Set<() => void>()
const endedListeners = new Set<(verseKey: string) => void>()
let element: HTMLAudioElement | null = null
let registered = false

function emit() {
  for (const listener of listeners) listener()
}

function setState(patch: Partial<AyahPlaybackState>) {
  state = { ...state, ...patch }
  emit()
}

function getEngine(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null
  if (!element) {
    element = new Audio()
    element.preload = "none"
    element.addEventListener("play", () => setState({ playing: true }))
    element.addEventListener("pause", () => setState({ playing: false }))
    element.addEventListener("ended", () => {
      const key = state.verseKey
      setState({ playing: false })
      if (key) for (const listener of endedListeners) listener(key)
    })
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
    }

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

  /** Called when the reader unmounts — never leave audio playing unseen. */
  stopIfOwner(): void {
    if (element && !element.paused) element.pause()
    if (state.verseKey) setState({ verseKey: null, playing: false })
  },

  /** Fires when an ayah finishes — used for auto-advance to the next ayah. */
  onEnded(listener: (verseKey: string) => void): () => void {
    endedListeners.add(listener)
    return () => {
      endedListeners.delete(listener)
    }
  },
}
