import { getDomain } from 'tldts'
import type { DailyRecord, DomainStats } from '../types/tracking'

export interface SiteRow extends DomainStats {
  /** The subdomains behind a group, longest first. Empty for a single address. */
  children: DomainStats[]
}

export interface PeriodSummary {
  totalSeconds: number
  totalVisits: number
  listeningSeconds: number
  /** Longest first. */
  sites: SiteRow[]
}

/** `docs.google.com` belongs to `google.com`; `localhost` and IP addresses stand alone. */
export function mainDomain(domain: string): string {
  return getDomain(domain, { allowPrivateDomains: true }) ?? domain
}

const bySeconds = (a: DomainStats, b: DomainStats) => b.seconds - a.seconds

function addStats(target: DomainStats, stats: DomainStats): void {
  target.seconds += Math.max(0, stats.seconds)
  target.visits += Math.max(0, stats.visits)
  target.lastVisited = Math.max(target.lastVisited, stats.lastVisited)
}

const emptyStats = (domain: string): DomainStats => ({
  domain,
  seconds: 0,
  visits: 0,
  lastVisited: 0,
})

/** Totals over some days, with subdomains gathered under their main domain when `group`. */
export function summarize(
  dailyRecords: Record<string, DailyRecord>,
  dateKeys: string[],
  group = true,
): PeriodSummary {
  let totalSeconds = 0
  let listeningSeconds = 0
  const hosts = new Map<string, DomainStats>()

  for (const key of dateKeys) {
    const record = dailyRecords[key]
    if (!record) continue
    totalSeconds += Math.max(0, record.totalSeconds)
    listeningSeconds += record.listening?.totalSeconds ?? 0
    for (const [domain, stats] of Object.entries(record.domains)) {
      if (!hosts.has(domain)) hosts.set(domain, emptyStats(domain))
      addStats(hosts.get(domain)!, stats)
    }
  }

  const rows = new Map<string, SiteRow>()
  for (const host of hosts.values()) {
    const name = group ? mainDomain(host.domain) : host.domain
    if (!rows.has(name)) rows.set(name, { ...emptyStats(name), children: [] })
    const row = rows.get(name)!
    addStats(row, host)
    row.children.push(host)
  }

  const sites = [...rows.values()].sort(bySeconds)
  for (const row of sites) {
    // A "group" that is only its own main domain has nothing to expand.
    if (row.children.length === 1 && row.children[0].domain === row.domain) row.children = []
    else row.children.sort(bySeconds)
  }

  const totalVisits = sites.reduce((sum, row) => sum + row.visits, 0)
  return { totalSeconds, totalVisits, listeningSeconds, sites }
}

/** Average over the days that have any time, so untracked days do not drag it down. */
export function averageTracked(values: number[]): number {
  const tracked = values.filter((value) => value > 0)
  return tracked.length ? tracked.reduce((sum, value) => sum + value, 0) / tracked.length : 0
}

/** Percent change against the previous period, or `null` when there is nothing to compare. */
export function percentChange(current: number, previous: number): number | null {
  return previous > 0 ? Math.round(((current - previous) / previous) * 100) : null
}
