import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computeBadges, computeRecords, computeStreak, newlyEarned, dayStatus } from '../src/lib/rewards'
import type { DailyRecord } from '../src/types/tracking'
import { startWorker } from './harness'

const budget = { dailyBudgetMinutes: 60, siteLimits: {} }

/** `{ '2026-03-02': 30 }` means 30 minutes that day on one site. */
function records(minutes: Record<string, number>, domain = 'a.com') {
  return Object.fromEntries(
    Object.entries(minutes).map(([date, value]): [string, DailyRecord] => [
      date,
      {
        date,
        totalSeconds: value * 60,
        domains: { [domain]: { domain, seconds: value * 60, visits: 1, lastVisited: 0 } },
      },
    ]),
  )
}

/** `count` days from Monday 2 March 2026. */
function march(count: number, minutes = 30) {
  return records(
    Object.fromEntries(
      Array.from({ length: count }, (_, i) => [`2026-03-${String(i + 2).padStart(2, '0')}`, minutes]),
    ),
  )
}

describe('streaks', () => {
  it('counts a day only after it ends', () => {
    const data = records({ '2026-03-09': 30, '2026-03-10': 30 })
    expect(computeStreak(data, budget, '2026-03-10').current).toBe(1)
    expect(computeStreak(data, budget, '2026-03-11').current).toBe(2)
  })

  it('skips days with no data and breaks on a day over budget', () => {
    const data = records({ '2026-03-01': 90, '2026-03-02': 10, '2026-03-05': 10 })
    expect(computeStreak(data, budget, '2026-03-10')).toMatchObject({ current: 2, best: 2 })
  })

  it('breaks when one site passes its limit, including its subdomains', () => {
    const data = records({ '2026-03-02': 30 }, 'm.youtube.com')
    const limited = { ...budget, siteLimits: { 'youtube.com': 15 } }
    expect(computeStreak(data, limited, '2026-03-10').current).toBe(0)
  })

  it('has no streak without a budget', () => {
    const none = { dailyBudgetMinutes: null, siteLimits: {} }
    expect(computeStreak(march(7), none, '2026-03-20').best).toBe(0)
  })
})

describe('badges', () => {
  it('unlocks each earned badge once, dated when it was reached', () => {
    const badges = computeBadges(march(7), budget, '2026-03-20')
    const first = newlyEarned(badges, {})

    expect(first).toEqual({
      'first-week': '2026-03-08',
      'streak-7': '2026-03-08',
      'quiet-weekend': '2026-03-08',
      'budget-week': '2026-03-08',
    })
    expect(newlyEarned(badges, first)).toEqual({})
  })

  it('shows progress on locked badges', () => {
    const badges = computeBadges(march(3), budget, '2026-03-20')
    expect(badges.find((badge) => badge.id === 'streak-7')).toMatchObject({ progress: 3, goal: 7 })
  })

  it('finds the lowest day and the best finished week', () => {
    const data = { ...march(7, 40), ...records({ '2026-03-11': 5 }) }
    expect(computeRecords(data, '2026-03-20')).toEqual({
      lowestDay: { dateKey: '2026-03-11', seconds: 300 },
      bestWeek: { dateKey: '2026-03-02', seconds: 2400 },
    })
  })
})

describe('goals and badges in storage', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 2, 10, 12))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('keeps the first unlock date, and backups keep goals and badges', async () => {
    const worker = await startWorker()
    await worker.send({ type: 'SAVE_BADGES', badges: { 'first-week': '2026-03-08' } })
    await worker.send({ type: 'SAVE_BADGES', badges: { 'first-week': '2026-03-09' } })
    expect(worker.store.badges).toEqual({ 'first-week': '2026-03-08' })

    await worker.send({
      type: 'IMPORT_DATA',
      dailyRecords: {},
      badges: { 'streak-7': '2026-02-01' },
      settings: { dailyBudgetMinutes: 120, siteLimits: { 'www.YouTube.com': 30, bad: -1 } },
    })
    expect(worker.store.badges).toMatchObject({ 'streak-7': '2026-02-01' })
    expect(worker.store.settings).toMatchObject({
      dailyBudgetMinutes: 120,
      siteLimits: { 'youtube.com': 30 },
      rewardsEnabled: true,
      showTimeBadge: false,
    })

    await worker.send({ type: 'CLEAR_HISTORY' })
    expect(worker.store.badges).toEqual({})
  })
})

describe('day status', () => {
  const budget = { dailyBudgetMinutes: 60, siteLimits: {} }
  const day = (date: string, totalSeconds: number) => ({ date, totalSeconds, domains: {} })
  const records = {
    '2026-03-01': day('2026-03-01', 100),
    '2026-03-02': day('2026-03-02', 9000),
    '2026-03-04': day('2026-03-04', 9000),
  }
  const status = (dateKey: string) => dayStatus(records, budget, dateKey, '2026-03-04')

  it('marks finished days, today and days without data', () => {
    expect(['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05'].map(status)).toEqual(
      ['met', 'missed', 'empty', 'over', 'empty'],
    )
  })
})
