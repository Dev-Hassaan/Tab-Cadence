import type { SessionEntry, SessionLog } from '../types/tracking'
import { parseDateKey } from './format'
import { mainDomain } from './summary'

/** A pause this long counts as a break. */
export const BREAK_MS = 5 * 60_000
/** Pauses up to this long do not interrupt a focus stretch. */
const STRETCH_GAP_MS = 60_000

const length = (entry: SessionEntry) => Math.max(0, entry.end - entry.start)

export function activeEntries(entries: SessionEntry[] = []): SessionEntry[] {
  return entries.filter((entry) => entry.type === 'active').sort((a, b) => a.start - b.start)
}

export interface DayStats {
  activeSeconds: number
  /** Longest unbroken time on one site and its subdomains. */
  longestStretchSeconds: number
  averageSessionSeconds: number
  breaks: number
  switchesPerHour: number
  /** Longest time from one break to the next. */
  longestRunSeconds: number
}

export function dayStats(entries: SessionEntry[] = []): DayStats {
  const stretches: number[] = []
  let total = 0
  let breaks = 0
  let switches = 0
  let longestRun = 0
  let runStart = 0
  let previous: SessionEntry | undefined

  for (const entry of activeEntries(entries)) {
    total += length(entry)
    const gap = previous ? entry.start - previous.end : Infinity
    const sameSite = previous && mainDomain(previous.domain) === mainDomain(entry.domain)

    if (sameSite && gap <= STRETCH_GAP_MS) stretches[stretches.length - 1] += length(entry)
    else stretches.push(length(entry))

    if (gap >= BREAK_MS) {
      if (previous) breaks += 1
      runStart = entry.start
    } else if (!sameSite) {
      switches += 1
    }
    longestRun = Math.max(longestRun, entry.end - runStart)
    previous = entry
  }

  const seconds = (ms: number) => Math.round(ms / 1000)
  return {
    activeSeconds: seconds(total),
    longestStretchSeconds: seconds(Math.max(0, ...stretches)),
    averageSessionSeconds: stretches.length ? seconds(total / stretches.length) : 0,
    breaks,
    switchesPerHour: total > 0 ? Math.round((switches / (total / 3_600_000)) * 10) / 10 : 0,
    longestRunSeconds: seconds(longestRun),
  }
}

/** Active seconds in each hour of the day. */
export function hourlySeconds(entries: SessionEntry[] = []): number[] {
  const hours = new Array<number>(24).fill(0)
  for (const entry of activeEntries(entries)) {
    let cursor = entry.start
    while (cursor < entry.end) {
      const date = new Date(cursor)
      const nextHour = new Date(cursor).setMinutes(60, 0, 0)
      const stop = Math.min(entry.end, nextHour)
      hours[date.getHours()] += (stop - cursor) / 1000
      cursor = stop
    }
  }
  return hours
}

/** Active seconds per hour for the five longest sites, then the rest as "Other". */
export function hourlyBySite(entries: SessionEntry[] = []) {
  const bySite = new Map<string, SessionEntry[]>()
  for (const entry of activeEntries(entries)) {
    const site = mainDomain(entry.domain)
    bySite.set(site, [...(bySite.get(site) ?? []), entry])
  }
  const total = (list: SessionEntry[]) => list.reduce((sum, entry) => sum + length(entry), 0)
  const sorted = [...bySite].sort((a, b) => total(b[1]) - total(a[1]))
  const sites = sorted.slice(0, 5).map(([name, list]) => ({ name, hours: hourlySeconds(list) }))
  const rest = sorted.slice(5).flatMap(([, list]) => list)
  if (rest.length) sites.push({ name: 'Other', hours: hourlySeconds(rest) })
  return sites
}

/**
 * Average active seconds in each hour, over the days that have a log. The first row is the
 * whole week, then Monday to Sunday.
 */
export function dailyRhythm(log: SessionLog): number[][] {
  const totals = Array.from({ length: 8 }, () => new Array<number>(24).fill(0))
  const days = new Array<number>(8).fill(0)
  for (const [dateKey, entries] of Object.entries(log)) {
    if (!activeEntries(entries).length) continue
    const weekday = 1 + ((parseDateKey(dateKey).getDay() + 6) % 7)
    const hours = hourlySeconds(entries)
    for (const row of [0, weekday]) {
      days[row] += 1
      hours.forEach((seconds, hour) => (totals[row][hour] += seconds))
    }
  }
  return totals.map((row, i) => row.map((seconds) => Math.round(seconds / Math.max(1, days[i]))))
}

/** Active seconds on `dateKey` up to the clock time of `now`, for a fair comparison. */
export function secondsByTimeOfDay(
  entries: SessionEntry[] = [],
  dateKey: string,
  now: number,
): number {
  const time = new Date(now)
  const limit = parseDateKey(dateKey).setHours(time.getHours(), time.getMinutes(), time.getSeconds())
  const ms = activeEntries(entries).reduce(
    (sum, entry) => sum + Math.max(0, Math.min(entry.end, limit) - entry.start),
    0,
  )
  return Math.round(ms / 1000)
}

export function toCsv(log: SessionLog): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const clock = (ms: number) => {
    const date = new Date(ms)
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  }
  const rows = Object.keys(log)
    .sort()
    .flatMap((dateKey) =>
      [...log[dateKey]]
        .sort((a, b) => a.start - b.start)
        .map((entry) =>
          [
            dateKey,
            clock(entry.start),
            clock(entry.end),
            Math.round(length(entry) / 1000),
            `"${entry.domain.replaceAll('"', '""')}"`,
            entry.type,
            entry.reason,
          ].join(','),
        ),
    )
  return ['date,start,end,seconds,site,type,ended', ...rows].join('\r\n') + '\r\n'
}
