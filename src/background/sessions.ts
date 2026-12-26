import type { EndReason, SessionEntry } from '../types/tracking'
import { type BackgroundStorage, EMPTY_SESSION, ensureDailyRecord } from './storage'
import { type DayChunk, getLocalDateKey, MAX_GAP_MS, splitByDay } from './time'

interface TimedSession {
  domain: string | null
  lastTickTimestamp: number | null
  logStart?: number
  logSeconds?: number
}

/** Turns the entry being built into a finished log entry. */
function closeEntry(
  storage: BackgroundStorage,
  session: TimedSession,
  type: SessionEntry['type'],
  reason: EndReason,
): void {
  const { domain, logStart, logSeconds } = session
  if (!domain || logStart === undefined || !logSeconds) return
  storage.pendingLog.push({
    domain,
    start: logStart,
    end: logStart + logSeconds * 1000,
    type,
    reason,
  })
  session.logSeconds = 0
}

/** Adds a chunk to the entry being built, starting a new entry on a new day. */
function logChunk(
  storage: BackgroundStorage,
  session: TimedSession,
  type: SessionEntry['type'],
  chunk: DayChunk,
): void {
  if (session.logStart !== undefined && session.logSeconds) {
    if (getLocalDateKey(new Date(session.logStart)) !== chunk.dateKey) {
      closeEntry(storage, session, type, 'midnight')
    }
  }
  if (!session.logSeconds) session.logStart = chunk.startMs
  session.logSeconds = (session.logSeconds ?? 0) + chunk.seconds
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

export function endActive(storage: BackgroundStorage, reason: EndReason): void {
  closeEntry(storage, storage.activeSession, 'active', reason)
  const { domain, lastTickTimestamp } = storage.activeSession
  if (domain && lastTickTimestamp !== null) {
    storage.lastVisit = { domain, endedAt: lastTickTimestamp }
  }
  storage.activeSession = { ...EMPTY_SESSION }
}

export function endListening(storage: BackgroundStorage, reason: EndReason): void {
  if (storage.listeningSession) {
    closeEntry(storage, storage.listeningSession, 'listening', reason)
  }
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
    endActive(storage, 'closed')
    return true
  }

  for (const chunk of chunks) {
    logChunk(storage, session, 'active', chunk)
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
    endListening(storage, 'closed')
    return true
  }

  for (const chunk of chunks) {
    logChunk(storage, session, 'listening', chunk)
    const record = ensureDailyRecord(storage.dailyRecords, chunk.dateKey)
    record.listening ??= { totalSeconds: 0, domains: {} }
    record.listening.totalSeconds += chunk.seconds
    record.listening.domains[session.domain] =
      (record.listening.domains[session.domain] ?? 0) + chunk.seconds
  }

  return session.lastTickTimestamp !== before
}
