import type { DailyRecord } from '../types/tracking'
import { formatFullDate, getLocalDateKey } from './format'

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4

export interface HeatmapCell {
  dateKey: string
  seconds: number
  level: HeatmapLevel
  formattedDate: string
  inRange: boolean
}

function getLevel(seconds: number, maxSeconds: number): HeatmapLevel {
  if (seconds <= 0 || maxSeconds <= 0) return 0
  return Math.min(4, Math.ceil((seconds / maxSeconds) * 4)) as HeatmapLevel
}

function getRangeBounds(range: string) {
  const today = new Date()
  today.setHours(12, 0, 0, 0)

  if (range.startsWith('year-')) {
    const year = Number(range.slice(5))
    if (Number.isInteger(year) && year >= 2000 && year <= 2100) {
      return {
        rangeStart: new Date(year, 0, 1, 12),
        rangeEnd: new Date(year, 11, 31, 12),
        description: `Daily browsing intensity across ${year}`,
      }
    }
  }

  const sixMonths = range === '6m'
  const start = new Date(today)
  start.setDate(today.getDate() - (sixMonths ? 181 : 364))
  return {
    rangeStart: start,
    rangeEnd: today,
    description: `Daily browsing intensity over the last ${sixMonths ? 6 : 12} months`,
  }
}

export function buildRangeOptions(dailyRecords: Record<string, DailyRecord>) {
  const currentYear = new Date().getFullYear()
  const years = new Set<number>([currentYear])

  for (const dateKey of Object.keys(dailyRecords)) {
    const year = Number(dateKey.slice(0, 4))
    if (year >= 2000 && year <= currentYear) years.add(year)
  }

  return [
    { value: '1y', label: 'Last 12 Months' },
    { value: '6m', label: 'Last 6 Months' },
    ...[...years]
      .sort((a, b) => b - a)
      .map((year) => ({ value: `year-${year}`, label: String(year) })),
  ]
}

export function buildHeatmapData(dailyRecords: Record<string, DailyRecord>, range: string) {
  const { rangeStart, rangeEnd, description } = getRangeBounds(range)

  // Snap grid start back to Sunday and grid end forward to Saturday.
  const gridStart = new Date(rangeStart)
  gridStart.setDate(rangeStart.getDate() - rangeStart.getDay())
  const gridEnd = new Date(rangeEnd)
  gridEnd.setDate(rangeEnd.getDate() + (6 - rangeEnd.getDay()))

  const rangeStartKey = getLocalDateKey(rangeStart)
  const rangeEndKey = getLocalDateKey(rangeEnd)
  const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'short' })

  const raw: { dateKey: string; seconds: number; date: Date; inRange: boolean }[] = []
  let max = 0
  let activeDays = 0
  let totalSeconds = 0
  let totalInRangeDays = 0

  for (const cursor = new Date(gridStart); cursor <= gridEnd; cursor.setDate(cursor.getDate() + 1)) {
    const date = new Date(cursor)
    const dateKey = getLocalDateKey(date)
    const inRange = dateKey >= rangeStartKey && dateKey <= rangeEndKey
    const seconds = inRange
      ? Math.max(0, Math.floor(dailyRecords[dateKey]?.totalSeconds ?? 0))
      : 0

    if (inRange) {
      totalInRangeDays += 1
      max = Math.max(max, seconds)
      if (seconds > 0) activeDays += 1
      totalSeconds += seconds
    }
    raw.push({ dateKey, seconds, date, inRange })
  }

  const weekCount = Math.ceil(raw.length / 7)
  const monthLabels: string[] = []
  let previousMonth = -1
  let lastLabelWeek = -10

  for (let week = 0; week < weekCount; week += 1) {
    const slice = raw.slice(week * 7, week * 7 + 7)
    const anchor =
      slice.find((item) => item.inRange && item.date.getDate() <= 7) ??
      (week === 0 ? slice.find((item) => item.inRange) : undefined)
    const month = anchor ? anchor.date.getMonth() : -1

    if (anchor && month !== previousMonth && week - lastLabelWeek >= 3) {
      monthLabels.push(monthFormatter.format(anchor.date))
      previousMonth = month
      lastLabelWeek = week
    } else {
      monthLabels.push('')
    }
  }

  const cells: HeatmapCell[] = raw.map((item) => ({
    dateKey: item.dateKey,
    seconds: item.seconds,
    level: item.inRange ? getLevel(item.seconds, max) : 0,
    formattedDate: formatFullDate(item.date),
    inRange: item.inRange,
  }))

  return { cells, weekCount, monthLabels, activeDays, totalInRangeDays, totalSeconds, description }
}
