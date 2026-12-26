import type { DailyRecord, DomainStats } from '../types/tracking'

export interface PeriodSummary {
  totalSeconds: number
  totalVisits: number
  domains: Record<string, DomainStats>
  /** Longest first. */
  domainsList: DomainStats[]
}

export function summarize(
  dailyRecords: Record<string, DailyRecord>,
  dateKeys: string[],
): PeriodSummary {
  let totalSeconds = 0
  let totalVisits = 0
  const domains: Record<string, DomainStats> = {}

  for (const key of dateKeys) {
    const record = dailyRecords[key]
    if (!record) continue
    totalSeconds += Math.max(0, record.totalSeconds)

    for (const [domain, stats] of Object.entries(record.domains)) {
      const sum = (domains[domain] ??= { domain, seconds: 0, visits: 0, lastVisited: 0 })
      sum.seconds += Math.max(0, stats.seconds)
      sum.visits += Math.max(0, stats.visits)
      sum.lastVisited = Math.max(sum.lastVisited, stats.lastVisited)
      totalVisits += Math.max(0, stats.visits)
    }
  }

  const domainsList = Object.values(domains).sort((a, b) => b.seconds - a.seconds)
  return { totalSeconds, totalVisits, domains, domainsList }
}
