export const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`

/** The hours with anything in them, plus one quiet hour on each side. */
export function busyRange(hours: number[]) {
  const first = hours.findIndex((value) => value > 0)
  if (first < 0) return [0, 24]
  const last = hours.findLastIndex((value) => value > 0)
  return [Math.max(0, first - 1), Math.min(24, last + 2)]
}
