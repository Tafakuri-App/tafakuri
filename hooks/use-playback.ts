"use client"

import { useSyncExternalStore } from "react"
import { playback } from "@/lib/sauti/playback-store"

/** Shared audio playback state (track, playing, currentTime, duration) across components. */
export function usePlayback() {
  return useSyncExternalStore(playback.subscribe, playback.getSnapshot, playback.getServerSnapshot)
}
