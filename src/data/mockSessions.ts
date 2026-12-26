import type { DailyRecord, SessionEntry, SessionLog } from '../types/tracking'
import { parseDateKey } from '../lib/format'

const DAYS = 42
const CHUNK_SECONDS = 14 * 60

/** Sample log for `npm run dev`: each day's site totals cut into sessions through the day. */
export function createMockSessions(dailyRecords: Record<string, DailyRecord>): SessionLog {
  const log: SessionLog = {}

  for (const dateKey of Object.keys(dailyRecords).sort().slice(-DAYS)) {
    const left = Object.values(dailyRecords[dateKey].domains).map((stats) => ({
      domain: stats.domain,
      seconds: stats.seconds,
    }))
    const entries: SessionEntry[] = []
    const seed = parseDateKey(dateKey).getDate()
    let cursor = parseDateKey(dateKey).setHours(8 + (seed % 3), (seed * 7) % 60, 0, 0)

    for (let turn = 0; left.some((item) => item.seconds > 0); turn += 1) {
      const waiting = left.filter((item) => item.seconds > 0)
      const item = waiting[(turn + seed) % waiting.length]
      const seconds = Math.min(item.seconds, 60 + ((turn * 197 + seed * 31) % CHUNK_SECONDS))
      item.seconds -= seconds
      const idle = turn % 9 === 8
      entries.push({
        domain: item.domain,
        start: cursor,
        end: cursor + seconds * 1000,
        type: 'active',
        reason: idle ? 'idle' : 'switched',
      })
      cursor += seconds * 1000 + (idle ? (8 + (seed % 20)) * 60_000 : 2000)
    }
    log[dateKey] = entries
  }

  return log
}
