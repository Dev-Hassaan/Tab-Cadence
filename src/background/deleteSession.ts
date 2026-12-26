import type { SessionEntry } from '../types/tracking'
import { readStorage, SESSIONS_PREFIX, saveToStorage } from './storage'

export type SessionRef = Pick<SessionEntry, 'domain' | 'start' | 'type'>

/**
 * Removes one log entry and takes its time off that day. Totals are reduced, not rebuilt
 * from the log, because older time may have no log entries. Returns false if not found.
 */
export async function deleteSession(dateKey: string, ref: SessionRef): Promise<boolean> {
  const key = SESSIONS_PREFIX + dateKey
  const entries = ((await chrome.storage.local.get(key))[key] as SessionEntry[] | undefined) ?? []
  const index = entries.findIndex(
    (entry) =>
      entry.start === ref.start && entry.domain === ref.domain && entry.type === ref.type,
  )
  if (index < 0) return false

  const [removed] = entries.splice(index, 1)
  const seconds = Math.round((removed.end - removed.start) / 1000)
  const { dailyRecords } = await readStorage()
  const record = dailyRecords[dateKey]
  const { domain, type } = removed

  if (record && type === 'active') {
    const stats = record.domains[domain]
    if (stats) {
      const taken = Math.min(stats.seconds, seconds)
      stats.seconds -= taken
      record.totalSeconds = Math.max(0, record.totalSeconds - taken)
      const stillLogged = entries.some((entry) => entry.domain === domain && entry.type === type)
      if (stats.seconds === 0 && !stillLogged) delete record.domains[domain]
    }
  } else if (record?.listening) {
    const { listening } = record
    const taken = Math.min(listening.domains[domain] ?? 0, seconds)
    listening.domains[domain] = (listening.domains[domain] ?? 0) - taken
    listening.totalSeconds = Math.max(0, listening.totalSeconds - taken)
    if (listening.domains[domain] === 0) delete listening.domains[domain]
  }

  await saveToStorage({ [key]: entries, dailyRecords })
  return true
}
