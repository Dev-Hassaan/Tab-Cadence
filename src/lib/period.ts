import { formatDayDate, getLocalDateKey, parseDateKey, recentDateKeys } from './format'

export type Timeframe = 'today' | '7d' | '30d' | '90d' | '1y' | 'custom'

export const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  today: 'Today',
  '7d': '7 Days',
  '30d': '30 Days',
  '90d': '90 Days',
  '1y': '1 Year',
  custom: 'Custom',
}

const DAYS = { today: 1, '7d': 7, '30d': 30, '90d': 90, '1y': 365 } as const
const MAX_DAYS = 3660

export interface CustomRange {
  from: string
  to: string
}

export interface Period {
  timeframe: Timeframe
  /** Oldest first. */
  keys: string[]
  /** The same number of days just before. */
  previousKeys: string[]
  label: string
  compareLabel: string
  /** Changes when the shown days change, so entrance animations play again. */
  key: string
}

function daysBetween(from: string, to: string): number {
  return Math.round((parseDateKey(to).getTime() - parseDateKey(from).getTime()) / 86_400_000)
}

export function buildPeriod(timeframe: Timeframe, custom: CustomRange): Period {
  const todayKey = getLocalDateKey()
  let count: number
  let offset = 0

  if (timeframe === 'custom') {
    const [from, to] = [custom.from || todayKey, custom.to || todayKey].sort()
    offset = Math.max(0, daysBetween(to, todayKey))
    count = Math.min(MAX_DAYS, Math.max(1, daysBetween(from, todayKey) - offset + 1))
  } else {
    count = DAYS[timeframe]
  }

  const keys = recentDateKeys(count, offset)
  const range = `${formatDayDate(parseDateKey(keys[0]))} – ${formatDayDate(parseDateKey(keys[keys.length - 1]))}`

  return {
    timeframe,
    keys,
    previousKeys: recentDateKeys(count, offset + count),
    label: timeframe === 'custom' ? range : TIMEFRAME_LABELS[timeframe],
    compareLabel:
      timeframe === 'today' ? 'vs all of yesterday' : `vs prev ${count} ${count === 1 ? 'day' : 'days'}`,
    key: `${timeframe}:${keys[0]}:${keys.length}`,
  }
}
