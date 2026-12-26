import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dailyRhythm, dayStats, hourlyBySite, hourlySeconds, secondsByTimeOfDay, toCsv } from '../src/lib/activity'
import { getLocalDateKey } from '../src/lib/format'
import type { SessionEntry } from '../src/types/tracking'
import { startWorker } from './harness'

const at = (hour: number, minute = 0) => new Date(2026, 2, 10, hour, minute).getTime()
const entry = (domain: string, start: number, end: number): SessionEntry => ({
  domain,
  start,
  end,
  type: 'active',
  reason: 'switched',
})

const day = [
  entry('docs.google.com', at(9, 0), at(9, 20)),
  entry('mail.google.com', at(9, 20), at(9, 30)),
  entry('github.com', at(9, 30), at(9, 50)),
  entry('github.com', at(10, 30), at(11, 30)),
]

describe('log numbers', () => {
  it('finds stretches, breaks, switches and runs', () => {
    expect(dayStats(day)).toEqual({
      activeSeconds: 110 * 60,
      longestStretchSeconds: 60 * 60,
      averageSessionSeconds: Math.round((110 * 60) / 3),
      breaks: 1,
      switchesPerHour: 0.5,
      longestRunSeconds: 60 * 60,
    })
    expect(dayStats([]).activeSeconds).toBe(0)
  })

  it('splits time across hours', () => {
    const hours = hourlySeconds(day)
    expect([hours[9], hours[10], hours[11]]).toEqual([50 * 60, 30 * 60, 30 * 60])
  })

  it('splits each hour by site', () => {
    const sites = hourlyBySite(day)
    expect(sites.map((site) => site.name)).toEqual(['github.com', 'google.com'])
    expect(sites[1].hours[9]).toBe(30 * 60)
  })

  it('averages each hour over the logged days', () => {
    const rhythm = dailyRhythm({ '2026-03-10': day, '2026-03-11': day.slice(0, 1), '2026-03-12': [] })
    expect(rhythm[0][9]).toBe(35 * 60)
    expect(rhythm[2][9]).toBe(50 * 60)
    expect(rhythm[3][9]).toBe(20 * 60)
    expect(rhythm[4][9]).toBe(0)
  })

  it('counts another day only up to the same clock time', () => {
    expect(secondsByTimeOfDay(day, '2026-03-10', new Date(2026, 2, 11, 9, 25).getTime())).toBe(
      25 * 60,
    )
  })

  it('writes one CSV row per entry', () => {
    const lines = toCsv({ '2026-03-10': day }).trim().split('\r\n')
    expect(lines).toHaveLength(5)
    expect(lines[1]).toBe('2026-03-10,09:00:00,09:20:00,1200,"docs.google.com",active,switched')
  })
})

describe('deleting an entry', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  })
  afterEach(() => vi.useRealTimers())

  it('takes its time off the day and keeps older unlogged time', async () => {
    const dateKey = getLocalDateKey(new Date(at(12)))
    const removed = entry('github.com', at(9), at(9, 10))
    const worker = await startWorker({
      [`sessions:${dateKey}`]: [removed],
      dailyRecords: {
        [dateKey]: {
          date: dateKey,
          totalSeconds: 1500,
          domains: {
            'github.com': { domain: 'github.com', seconds: 700, visits: 2, lastVisited: 0 },
            'figma.com': { domain: 'figma.com', seconds: 800, visits: 1, lastVisited: 0 },
          },
        },
      },
    })

    const message = { type: 'DELETE_SESSION', dateKey, entry: removed }
    expect(await worker.send(message)).toMatchObject({ ok: true })
    const { dailyRecords } = worker.store as { dailyRecords: Record<string, any> }
    expect(dailyRecords[dateKey].totalSeconds).toBe(900)
    expect(dailyRecords[dateKey].domains['github.com'].seconds).toBe(100)
    expect(worker.store[`sessions:${dateKey}`]).toEqual([])
    expect(await worker.send(message)).toMatchObject({ ok: false })
  })
})
