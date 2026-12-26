import { describe, expect, it } from 'vitest'
import { buildPeriod } from '../src/lib/period'
import { averageTracked, percentChange, summarize } from '../src/lib/summary'
import type { DailyRecord } from '../src/types/tracking'

function record(date: string, sites: Record<string, number>): DailyRecord {
  return {
    date,
    totalSeconds: Object.values(sites).reduce((sum, seconds) => sum + seconds, 0),
    domains: Object.fromEntries(
      Object.entries(sites).map(([domain, seconds]) => [
        domain,
        { domain, seconds, visits: 1, lastVisited: 0 },
      ]),
    ),
  }
}

const records = {
  '2026-03-01': record('2026-03-01', { 'docs.google.com': 100, 'mail.google.com': 50 }),
  '2026-03-02': record('2026-03-02', {
    'google.com': 25,
    'docs.google.com': 10,
    'bbc.co.uk': 40,
    'news.bbc.co.uk': 5,
    localhost: 7,
    'github.com': 3,
  }),
}
const days = Object.keys(records)

describe('grouping', () => {
  it('makes each group equal the sum of its subdomains', () => {
    const { sites, totalSeconds } = summarize(records, days)
    for (const site of sites.filter((row) => row.children.length > 0)) {
      expect(site.seconds).toBe(site.children.reduce((sum, child) => sum + child.seconds, 0))
    }
    expect(sites.reduce((sum, site) => sum + site.seconds, 0)).toBe(totalSeconds)
    expect(sites.map((site) => [site.domain, site.seconds])).toEqual([
      ['google.com', 185],
      ['bbc.co.uk', 45],
      ['localhost', 7],
      ['github.com', 3],
    ])
    expect(sites.find((site) => site.domain === 'github.com')?.children).toEqual([])
  })

  it('keeps every address separate when asked', () => {
    expect(summarize(records, days, false).sites).toHaveLength(7)
  })
})

describe('averages and changes', () => {
  it('averages only days with time', () => {
    expect(averageTracked([0, 60, 0, 120])).toBe(90)
    expect(averageTracked([0, 0])).toBe(0)
  })

  it('has no change figure without a previous period', () => {
    expect(percentChange(50, 0)).toBeNull()
    expect(percentChange(50, 100)).toBe(-50)
  })
})

describe('periods', () => {
  it('compares a custom range with the same number of days before it', () => {
    const period = buildPeriod('custom', { from: '2026-03-10', to: '2026-03-08' })
    expect(period.keys).toEqual(['2026-03-08', '2026-03-09', '2026-03-10'])
    expect(period.previousKeys).toEqual(['2026-03-05', '2026-03-06', '2026-03-07'])
  })
})
