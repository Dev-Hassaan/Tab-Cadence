import type { BadgeLog, DailyRecord, SessionLog, TrackingSettings } from '../types/tracking'
import { dayStats } from './activity'
import { getLocalDateKey, parseDateKey } from './format'

type Records = Record<string, DailyRecord>
export type Budget = Pick<TrackingSettings, 'dailyBudgetMinutes' | 'siteLimits'>

/** Time on a site and its subdomains. */
export function siteSeconds(record: DailyRecord | undefined, site: string): number {
  return Object.values(record?.domains ?? {})
    .filter(({ domain }) => domain === site || domain.endsWith(`.${site}`))
    .reduce((sum, stats) => sum + stats.seconds, 0)
}

export function overLimitSites(record: DailyRecord | undefined, budget: Budget): string[] {
  return Object.entries(budget.siteLimits)
    .filter(([site, minutes]) => siteSeconds(record, site) > minutes * 60)
    .map(([site]) => site)
}

function isWithinBudget(record: DailyRecord, budget: Budget): boolean {
  const total = budget.dailyBudgetMinutes
  if (total === null) return false
  return record.totalSeconds <= total * 60 && overLimitSites(record, budget).length === 0
}

/**
 * How one calendar day stands against the budget. Today can only be on track or over,
 * because it counts once it has ended. `empty` days neither extend nor break a streak.
 */
export type DayStatus = 'met' | 'missed' | 'on-track' | 'over' | 'empty'

export function dayStatus(
  records: Records,
  budget: Budget,
  dateKey: string,
  todayKey: string,
): DayStatus {
  const record = records[dateKey]
  if (dateKey > todayKey || budget.dailyBudgetMinutes === null) return 'empty'
  if (dateKey === todayKey) {
    return !record || isWithinBudget(record, budget) ? 'on-track' : 'over'
  }
  if (!record || record.totalSeconds <= 0) return 'empty'
  return isWithinBudget(record, budget) ? 'met' : 'missed'
}

/** Finished days that have data, oldest first. Today is not over, so it never counts. */
function completedDays(records: Records, todayKey: string): DailyRecord[] {
  return Object.keys(records)
    .filter((key) => key < todayKey && records[key].totalSeconds > 0)
    .sort()
    .map((key) => records[key])
}

export interface Streak {
  current: number
  best: number
  /** The day a streak first reached each length, for dating badges. */
  reachedOn: (length: number) => string | undefined
}

/** Days with no data neither extend a streak nor break it. */
export function computeStreak(records: Records, budget: Budget, todayKey: string): Streak {
  let current = 0
  let best = 0
  const firstReached: string[] = []
  for (const record of completedDays(records, todayKey)) {
    current = isWithinBudget(record, budget) ? current + 1 : 0
    if (current > best) {
      best = current
      firstReached[current] = record.date
    }
  }
  return { current, best, reachedOn: (length) => firstReached[length] }
}

/** The Monday that starts the week containing `dateKey`. */
function weekStart(dateKey: string): string {
  const date = parseDateKey(dateKey)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return getLocalDateKey(date)
}

function groupByWeek(days: DailyRecord[]): DailyRecord[][] {
  const weeks = new Map<string, DailyRecord[]>()
  for (const day of days) {
    const key = weekStart(day.date)
    weeks.set(key, [...(weeks.get(key) ?? []), day])
  }
  return [...weeks.values()]
}

export interface Badge {
  id: string
  name: string
  description: string
  goal: number
  progress: number
  /** Set once the badge is earned by the data. */
  earnedOn?: string
}

export function computeBadges(records: Records, budget: Budget, todayKey: string): Badge[] {
  const days = completedDays(records, todayKey)
  const streak = computeStreak(records, budget, todayKey)
  const half = (budget.dailyBudgetMinutes ?? 0) * 30

  const weekends = groupByWeek(days).map((week) =>
    week.filter((day) => [0, 6].includes(parseDateKey(day.date).getDay())),
  )
  const isQuiet = (day: DailyRecord) => day.totalSeconds <= half
  const quietDays = Math.max(0, ...weekends.map((pair) => pair.filter(isQuiet).length))
  const quietWeekend = weekends.find((pair) => pair.filter(isQuiet).length === 2)

  const goodDays = (week: DailyRecord[]) => week.filter((day) => isWithinBudget(day, budget))
  const weeks = groupByWeek(days)
  const bestWeek = Math.max(0, ...weeks.map((week) => goodDays(week).length))
  const goodWeek = weeks.find((week) => goodDays(week).length === 7)

  const streakBadge = (id: string, goal: number): Badge => ({
    id,
    name: `${goal}-day streak`,
    description: `Stay within budget ${goal} days in a row.`,
    goal,
    progress: Math.min(goal, streak.best),
    earnedOn: streak.reachedOn(goal),
  })

  return [
    {
      id: 'first-week',
      name: 'First week',
      description: 'Track seven days.',
      goal: 7,
      progress: Math.min(7, days.length),
      earnedOn: days[6]?.date,
    },
    streakBadge('streak-7', 7),
    streakBadge('streak-30', 30),
    {
      id: 'quiet-weekend',
      name: 'Quiet weekend',
      description: 'Use half your budget or less on both weekend days.',
      goal: 2,
      progress: quietDays,
      earnedOn: quietWeekend?.at(-1)?.date,
    },
    {
      id: 'budget-week',
      name: 'Under budget all week',
      description: 'Stay within budget every day from Monday to Sunday.',
      goal: 7,
      progress: bestWeek,
      earnedOn: goodWeek?.at(-1)?.date,
    },
  ]
}

const FOCUS_GOAL_MINUTES = 30
/** A day counts for the breaks badge from this much active time. */
const BUSY_SECONDS = 2 * 3600
const MAX_RUN_SECONDS = 3600

/** Badges that need the session log. */
export function computeLogBadges(log: SessionLog, todayKey: string): Badge[] {
  const days = Object.keys(log)
    .sort()
    .map((dateKey) => ({ dateKey, stats: dayStats(log[dateKey]) }))
  const minutes = (seconds: number) => Math.floor(seconds / 60)
  const focused = days.find(
    ({ stats }) => minutes(stats.longestStretchSeconds) >= FOCUS_GOAL_MINUTES,
  )
  // Today is left out: a long run could still follow.
  const rested = days.find(
    ({ dateKey, stats }) =>
      dateKey < todayKey &&
      stats.activeSeconds >= BUSY_SECONDS &&
      stats.longestRunSeconds <= MAX_RUN_SECONDS,
  )

  return [
    {
      id: 'deep-focus',
      name: 'Deep focus',
      description: `Stay on one site for ${FOCUS_GOAL_MINUTES} minutes without switching.`,
      goal: FOCUS_GOAL_MINUTES,
      progress: Math.min(
        FOCUS_GOAL_MINUTES,
        Math.max(0, ...days.map(({ stats }) => minutes(stats.longestStretchSeconds))),
      ),
      earnedOn: focused?.dateKey,
    },
    {
      id: 'regular-breaks',
      name: 'Regular breaks',
      description: 'On a day with 2 hours or more, take a 5 minute break at least every hour.',
      goal: 1,
      progress: rested ? 1 : 0,
      earnedOn: rested?.dateKey,
    },
  ]
}

/** Badges the data has earned that were never recorded before. */
export function newlyEarned(badges: Badge[], unlocked: BadgeLog): BadgeLog {
  return Object.fromEntries(
    badges.flatMap((badge) =>
      badge.earnedOn && !unlocked[badge.id] ? [[badge.id, badge.earnedOn]] : [],
    ),
  )
}

export interface PersonalRecords {
  lowestDay?: { dateKey: string; seconds: number }
  /** Lowest daily average over a week with at least five tracked days. */
  bestWeek?: { dateKey: string; seconds: number }
}

export function computeRecords(records: Records, todayKey: string): PersonalRecords {
  const days = completedDays(records, todayKey)
  const lowest = days.toSorted((a, b) => a.totalSeconds - b.totalSeconds)[0]
  const weeks = groupByWeek(days.filter((day) => weekStart(day.date) !== weekStart(todayKey)))
    .filter((week) => week.length >= 5)
    .map((week) => ({
      dateKey: weekStart(week[0].date),
      seconds: week.reduce((sum, day) => sum + day.totalSeconds, 0) / week.length,
    }))
    .sort((a, b) => a.seconds - b.seconds)

  return {
    lowestDay: lowest && { dateKey: lowest.date, seconds: lowest.totalSeconds },
    bestWeek: weeks[0],
  }
}
