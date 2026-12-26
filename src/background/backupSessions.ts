import type { EndReason, SessionEntry, SessionLog } from '../types/tracking'
import { isValidDateKey } from './backup'
import {
  isPlainObject,
  normalizeDomain,
  readSessions,
  saveToStorage,
  SESSIONS_PREFIX,
} from './storage'

const END_REASONS: EndReason[] = [
  'switched',
  'idle',
  'locked',
  'unfocused',
  'paused',
  'left',
  'stopped',
  'midnight',
  'closed',
]

function sanitizeEntry(raw: unknown): SessionEntry | null {
  if (!isPlainObject(raw)) return null
  const { start, end, type, reason } = raw
  const domain = typeof raw.domain === 'string' ? normalizeDomain(raw.domain) : null
  if (!domain || typeof start !== 'number' || typeof end !== 'number') return null
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null
  if (type !== 'active' && type !== 'listening') return null
  return {
    domain,
    start,
    end,
    type,
    reason: END_REASONS.includes(reason as EndReason) ? (reason as EndReason) : 'switched',
  }
}

/** Backups from older versions have no session log, which is fine. */
export function validateImportSessions(
  raw: unknown,
): { ok: true; sessions: SessionLog } | { ok: false; error: string } {
  if (raw === undefined) return { ok: true, sessions: {} }
  if (!isPlainObject(raw)) return { ok: false, error: 'sessions must be an object keyed by date.' }

  const sessions: SessionLog = {}
  for (const [dateKey, entries] of Object.entries(raw)) {
    if (!isValidDateKey(dateKey) || !Array.isArray(entries)) {
      return { ok: false, error: `Invalid session log for "${dateKey}".` }
    }
    const sanitized = entries.map(sanitizeEntry)
    if (sanitized.includes(null)) {
      return { ok: false, error: `Invalid session entry in "${dateKey}".` }
    }
    sessions[dateKey] = sanitized as SessionEntry[]
  }
  return { ok: true, sessions }
}

const entryId = (entry: SessionEntry) => `${entry.type}|${entry.domain}|${entry.start}`

/** Adds imported entries, skipping any already stored. */
export async function mergeSessions(incoming: SessionLog): Promise<void> {
  const dateKeys = Object.keys(incoming)
  if (dateKeys.length === 0) return

  const stored = await readSessions(dateKeys)
  const payload: Record<string, unknown> = {}
  for (const dateKey of dateKeys) {
    const byId = new Map(
      [...incoming[dateKey], ...stored[dateKey]].map((entry) => [entryId(entry), entry]),
    )
    payload[SESSIONS_PREFIX + dateKey] = [...byId.values()].sort((a, b) => a.start - b.start)
  }
  await saveToStorage(payload)
}
