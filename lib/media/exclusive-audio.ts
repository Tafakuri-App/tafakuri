// Coordinates the app's two audio surfaces — /sauti tracks (GlobalAudioCard)
// and per-ayah recitation — so only one ever plays at a time. Each player
// registers a "pause me" function; before starting, it pauses the others.

type PauseFn = () => void

const pauseHandlers = new Set<PauseFn>()

/** Register a player's pause function. Safe to call once per player engine. */
export function registerAudioPlayer(pause: PauseFn): void {
  pauseHandlers.add(pause)
}

/** Pause every registered player except the one starting playback. */
export function pauseOtherAudioPlayers(self: PauseFn): void {
  for (const pause of pauseHandlers) {
    if (pause !== self) pause()
  }
}
