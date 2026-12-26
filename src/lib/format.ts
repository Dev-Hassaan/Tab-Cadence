/** One way to write durations and dates across the popup and dashboard. */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
  if (minutes > 0) return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`
  return `${seconds}s`
}

/** `HH:MM:SS`, only for the popup's ticking timers. */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  return [Math.floor(safe / 3600), Math.floor((safe % 3600) / 60), safe % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Noon on that local day, which stays on the same day across clock changes. */
export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

/** The `count` local days ending `offset` days before today, oldest first. */
export function recentDateKeys(count: number, offset = 0): string[] {
  const now = new Date()
  return Array.from({ length: count }, (_, index) =>
    getLocalDateKey(
      new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset - count + 1 + index, 12),
    ),
  )
}

const fullDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})
const dayDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

export const formatFullDate = (date: Date) => fullDate.format(date)
export const formatDayDate = (date: Date) => dayDate.format(date)

const AXIS_STEPS = [60, 300, 600, 900, 1800, 3600, 7200, 10800, 14400, 21600, 43200, 86400]

/** Evenly spaced, round axis values that cover `maxSeconds` in at most four steps. */
export function axisTicks(maxSeconds: number): number[] {
  const step =
    AXIS_STEPS.find((candidate) => candidate * 4 >= maxSeconds) ??
    Math.ceil(maxSeconds / 4 / 86400) * 86400
  const count = Math.max(1, Math.ceil(maxSeconds / step))
  return Array.from({ length: count + 1 }, (_, index) => index * step)
}
