import { Card, CardContent } from '@/components/ui/card'
import type { DayStats } from '../../../lib/activity'
import { formatDuration } from '../../../lib/format'

interface DayStatsCardsProps {
  stats: DayStats
  /** Active time the day before up to the same clock time, when it was logged. */
  previousSeconds: number | null
  isToday: boolean
}

export function DayStatsCards({ stats, previousSeconds, isToday }: DayStatsCardsProps) {
  const difference = previousSeconds === null ? null : stats.activeSeconds - previousSeconds
  const comparison =
    difference === null
      ? 'No log for the day before'
      : `${formatDuration(Math.abs(difference))} ${difference >= 0 ? 'more' : 'less'} than the day before${isToday ? ' by now' : ''}`
  const items = [
    ['Longest focus', formatDuration(stats.longestStretchSeconds), 'Unbroken time on one site'],
    ['Average session', formatDuration(stats.averageSessionSeconds), 'Before moving on'],
    ['Breaks', String(stats.breaks), 'Pauses of 5 minutes or more'],
    ['Switches', String(stats.switchesPerHour), 'Site changes per active hour'],
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[1.4fr_repeat(4,1fr)] short:gap-2.5">
      <Card className="col-span-2 bg-[var(--primary-container)] text-[var(--on-primary-container)] lg:col-span-1">
        <CardContent className="flex h-full flex-col justify-between gap-1.5 py-0.5 sm:gap-2 sm:py-1 short:gap-1 short:py-0">
          <span className="text-xs font-medium opacity-85">Active time</span>
          <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums sm:text-3xl short:text-2xl">
            {formatDuration(stats.activeSeconds)}
          </span>
          <span className="text-xs tabular-nums">{comparison}</span>
        </CardContent>
      </Card>
      {items.map(([label, value, detail]) => (
        <Card key={label}>
          <CardContent className="flex h-full flex-col justify-between gap-1.5 py-0.5 sm:gap-2 sm:py-1 short:gap-1 short:py-0">
            <span className="text-xs font-medium text-[var(--on-surface-variant)]">{label}</span>
            <span className="text-xl leading-none font-semibold text-[var(--on-surface)] tabular-nums sm:text-2xl short:text-xl">
              {value}
            </span>
            <span className="text-[11px] text-[var(--on-surface-variant)] sm:text-xs short:text-[11px]">{detail}</span>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
