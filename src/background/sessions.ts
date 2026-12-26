import { type BackgroundStorage, EMPTY_SESSION, ensureDailyRecord } from './storage'
import { type DayChunk, MAX_GAP_MS, splitByDay } from './time'

interface TimedSession {
  lastTickTimestamp: number | null
}

/**
 * Moves a session's tick forward and returns the time to record.
 * `'gap'` means too long passed to trust, so none of it may be counted.
 */
function advance(session: TimedSession, now: number, snapToNow: boolean): DayChunk[] | 'gap' {
  const last = session.lastTickTimestamp
  if (last === null) return []

  const elapsedMs = now - last
  if (elapsedMs > MAX_GAP_MS) return 'gap'

  const seconds = Math.max(0, Math.floor(elapsedMs / 1000))
  session.lastTickTimestamp = snapToNow ? now : last + seconds * 1000
  return splitByDay(last, seconds)
}

export function endActive(storage: BackgroundStorage): void {
  const { domain, lastTickTimestamp } = storage.activeSession
  if (domain && lastTickTimestamp !== null) {
    storage.lastVisit = { domain, endedAt: lastTickTimestamp }
  }
  storage.activeSession = { ...EMPTY_SESSION }
}

export function endListening(storage: BackgroundStorage): void {
  storage.listeningSession = null
}

/** Records active time since the last tick. Returns true when storage changed. */
export function flushActive(storage: BackgroundStorage, now: number, snapToNow: boolean): boolean {
  const session = storage.activeSession
  const domain = session.domain
  if (!domain || session.isPaused) return false

  const before = session.lastTickTimestamp
  const chunks = advance(session, now, snapToNow)
  if (chunks === 'gap') {
    endActive(storage)
    return true
  }

  for (const chunk of chunks) {
    const record = ensureDailyRecord(storage.dailyRecords, chunk.dateKey)
    // A day that has time always has at least one visit, even past midnight.
    record.domains[domain] ??= { domain, seconds: 0, visits: 1, lastVisited: now }
    record.domains[domain].seconds += chunk.seconds
    record.domains[domain].lastVisited = Math.min(chunk.endMs, now)
    record.totalSeconds += chunk.seconds
  }

  return session.lastTickTimestamp !== before
}

/** Records background sound time, kept apart from active time. */
export function flushListening(
  storage: BackgroundStorage,
  now: number,
  snapToNow: boolean,
): boolean {
  const session = storage.listeningSession
  if (!session) return false

  const before = session.lastTickTimestamp
  const chunks = advance(session, now, snapToNow)
  if (chunks === 'gap') {
    endListening(storage)
    return true
  }

  for (const chunk of chunks) {
    const record = ensureDailyRecord(storage.dailyRecords, chunk.dateKey)
    record.listening ??= { totalSeconds: 0, domains: {} }
    record.listening.totalSeconds += chunk.seconds
    record.listening.domains[session.domain] =
      (record.listening.domains[session.domain] ?? 0) + chunk.seconds
  }

  return session.lastTickTimestamp !== before
}
