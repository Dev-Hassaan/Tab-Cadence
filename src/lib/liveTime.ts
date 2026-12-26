import type { ActiveSession, DailyRecord } from '../types/tracking'
import { getLocalDateKey } from './format'

// Mirrors the tracker's gap limit: a tick older than this is not counted.
const MAX_LIVE_SECONDS = 90

/** Seconds to add on screen for a session that is still running. */
export function liveSecondsSince(lastTick: number, now: number): number {
  const seconds = Math.max(0, Math.floor((now - lastTick) / 1000))
  return seconds > MAX_LIVE_SECONDS ? 0 : seconds
}

/** Stored records plus the time of the session that is still running. */
export function withLiveSession(
  records: Record<string, DailyRecord>,
  session: ActiveSession,
  now: number,
): Record<string, DailyRecord> {
  const { domain, lastTickTimestamp, isPaused } = session
  if (isPaused || !domain || lastTickTimestamp === null) return records

  const extra = liveSecondsSince(lastTickTimestamp, now)
  if (extra === 0) return records

  const todayKey = getLocalDateKey(new Date(now))
  const today = records[todayKey] ?? { date: todayKey, totalSeconds: 0, domains: {} }
  const stats = today.domains[domain] ?? { domain, seconds: 0, visits: 1, lastVisited: now }

  return {
    ...records,
    [todayKey]: {
      ...today,
      totalSeconds: today.totalSeconds + extra,
      domains: { ...today.domains, [domain]: { ...stats, seconds: stats.seconds + extra } },
    },
  }
}
