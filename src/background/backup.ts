import type { DailyRecord, DomainStats, ListeningStats } from '../types/tracking'
import { isPlainObject, normalizeDomain } from './storage'

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/

export function isValidDateKey(dateKey: string): boolean {
  const match = DATE_KEY_RE.exec(dateKey)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(year, month - 1, day)
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  )
}

function toSafeInt(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.max(0, Math.floor(value))
}

/** Listening data is optional: backups from older versions do not have it. */
function sanitizeListening(raw: unknown): ListeningStats | undefined {
  if (!isPlainObject(raw) || !isPlainObject(raw.domains)) return undefined

  const domains: Record<string, number> = {}
  let sum = 0
  for (const [rawDomain, rawSeconds] of Object.entries(raw.domains)) {
    const domain = normalizeDomain(rawDomain)
    const seconds = toSafeInt(rawSeconds)
    if (!domain || seconds === null) continue
    domains[domain] = (domains[domain] ?? 0) + seconds
    sum += seconds
  }
  return { totalSeconds: Math.max(toSafeInt(raw.totalSeconds) ?? 0, sum), domains }
}

function mergeListening(a?: ListeningStats, b?: ListeningStats): ListeningStats | undefined {
  if (!a || !b) return a ?? b
  const domains = { ...a.domains }
  for (const [domain, seconds] of Object.entries(b.domains)) {
    domains[domain] = Math.max(domains[domain] ?? 0, seconds)
  }
  const sum = Object.values(domains).reduce((total, seconds) => total + seconds, 0)
  return { totalSeconds: Math.max(a.totalSeconds, b.totalSeconds, sum), domains }
}

export function validateImportDailyRecords(
  raw: unknown,
):
  | { ok: true; records: Record<string, DailyRecord>; importedDays: number }
  | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'dailyRecords must be an object keyed by YYYY-MM-DD.' }
  }

  const sanitized: Record<string, DailyRecord> = {}
  const entries = Object.entries(raw)

  for (const [dateKey, rawRecord] of entries) {
    if (!isValidDateKey(dateKey)) {
      return { ok: false, error: `Invalid date key "${dateKey}". Expected YYYY-MM-DD.` }
    }
    if (!isPlainObject(rawRecord) || !isPlainObject(rawRecord.domains)) {
      return { ok: false, error: `Record for "${dateKey}" must include a domains object.` }
    }
    if (rawRecord.date !== undefined && rawRecord.date !== dateKey) {
      return { ok: false, error: `Record date mismatch for "${dateKey}".` }
    }

    const totalSeconds = toSafeInt(rawRecord.totalSeconds)
    if (totalSeconds === null) {
      return { ok: false, error: `Invalid totalSeconds value for "${dateKey}".` }
    }

    const domains: Record<string, DomainStats> = {}
    let domainSecondsSum = 0

    for (const [rawDomainKey, rawStats] of Object.entries(rawRecord.domains)) {
      const normalizedKey = normalizeDomain(rawDomainKey)
      if (!normalizedKey) {
        return { ok: false, error: `Invalid domain key "${rawDomainKey}" in "${dateKey}".` }
      }
      if (!isPlainObject(rawStats)) {
        return { ok: false, error: `Invalid stats object for "${rawDomainKey}" in "${dateKey}".` }
      }
      if (rawStats.domain !== undefined && typeof rawStats.domain !== 'string') {
        return { ok: false, error: `Invalid domain field for "${rawDomainKey}" in "${dateKey}".` }
      }

      const seconds = toSafeInt(rawStats.seconds)
      const visits = toSafeInt(rawStats.visits)
      const lastVisited = toSafeInt(rawStats.lastVisited)
      if (seconds === null || visits === null || lastVisited === null) {
        return { ok: false, error: `Invalid numeric stats for "${rawDomainKey}" in "${dateKey}".` }
      }

      const existing = domains[normalizedKey]
      if (existing) {
        existing.seconds += seconds
        existing.visits += visits
        existing.lastVisited = Math.max(existing.lastVisited, lastVisited)
      } else {
        domains[normalizedKey] = {
          domain: normalizedKey,
          seconds,
          visits,
          lastVisited,
        }
      }
      domainSecondsSum += seconds
    }

    sanitized[dateKey] = {
      date: dateKey,
      totalSeconds: Math.max(totalSeconds, domainSecondsSum),
      domains,
    }
    const listening = sanitizeListening(rawRecord.listening)
    if (listening) sanitized[dateKey].listening = listening
  }

  return { ok: true, records: sanitized, importedDays: entries.length }
}

export function mergeImportedRecords(
  target: Record<string, DailyRecord>,
  incoming: Record<string, DailyRecord>,
): void {
  for (const [dateKey, importedRecord] of Object.entries(incoming)) {
    const existingRecord = target[dateKey]
    if (!existingRecord) {
      target[dateKey] = importedRecord
      continue
    }

    const mergedDomains: Record<string, DomainStats> = { ...existingRecord.domains }
    for (const [domainKey, importedStats] of Object.entries(importedRecord.domains)) {
      const current = mergedDomains[domainKey]
      if (!current) {
        mergedDomains[domainKey] = { ...importedStats, domain: domainKey }
      } else {
        mergedDomains[domainKey] = {
          domain: domainKey,
          seconds: Math.max(current.seconds, importedStats.seconds),
          visits: Math.max(current.visits, importedStats.visits),
          lastVisited: Math.max(current.lastVisited, importedStats.lastVisited),
        }
      }
    }

    const domainSecondsSum = Object.values(mergedDomains).reduce(
      (sum, stats) => sum + stats.seconds,
      0,
    )
    target[dateKey] = {
      date: dateKey,
      totalSeconds: Math.max(existingRecord.totalSeconds, importedRecord.totalSeconds, domainSecondsSum),
      domains: mergedDomains,
    }
    const listening = mergeListening(existingRecord.listening, importedRecord.listening)
    if (listening) target[dateKey].listening = listening
  }
}
