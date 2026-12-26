// Mirrors the tracker's gap limit: a tick older than this is not counted.
const MAX_LIVE_SECONDS = 90

/** Seconds to add on screen for a session that is still running. */
export function liveSecondsSince(lastTick: number, now: number): number {
  const seconds = Math.max(0, Math.floor((now - lastTick) / 1000))
  return seconds > MAX_LIVE_SECONDS ? 0 : seconds
}
