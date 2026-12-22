import { useMemo, useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import type { DailyRecord } from '../../types/tracking'

export interface ActivityHeatmapProps {
  dailyRecords: Record<string, DailyRecord>
}

interface HeatmapCell {
  dateKey: string
  seconds: number
  level: 0 | 1 | 2 | 3 | 4
  formattedDate: string
}

const HEATMAP_BG: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'var(--heatmap-0)',
  1: 'var(--heatmap-1)',
  2: 'var(--heatmap-2)',
  3: 'var(--heatmap-3)',
  4: 'var(--heatmap-4)',
}

const TOTAL_DAYS = 84
const WEEK_COUNT = 12
const ROWS_PER_WEEK = 7

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  if (safe === 0) return 'No activity'
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
  if (minutes > 0) return `${minutes}m`
  return `${safe}s`
}

function getLevel(seconds: number, maxSeconds: number): 0 | 1 | 2 | 3 | 4 {
  if (seconds <= 0 || maxSeconds <= 0) return 0
  const ratio = seconds / maxSeconds
  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3
  return 4
}

function buildHeatmapData(dailyRecords: Record<string, DailyRecord>) {
  const today = new Date()
  today.setHours(12, 0, 0, 0)

  const fullFormatter = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'short' })
  const weekdayFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'short' })

  const raw: Array<{
    dateKey: string
    seconds: number
    date: Date
  }> = []

  let max = 0
  let active = 0
  let sum = 0

  for (let index = 0; index < TOTAL_DAYS; index += 1) {
    const offset = TOTAL_DAYS - 1 - index
    const date = new Date(today)
    date.setDate(today.getDate() - offset)
    const dateKey = toLocalDateKey(date)
    const seconds = Math.max(0, Math.floor(dailyRecords[dateKey]?.totalSeconds ?? 0))
    if (seconds > max) max = seconds
    if (seconds > 0) active += 1
    sum += seconds
    raw.push({
      dateKey,
      seconds,
      date,
    })
  }

  const months: string[] = []
  let previousMonth = -1
  for (let week = 0; week < WEEK_COUNT; week += 1) {
    const weekStart = raw[week * ROWS_PER_WEEK]
    const month = weekStart ? weekStart.date.getMonth() : -1
    if (weekStart && (week === 0 || month !== previousMonth)) {
      months.push(monthFormatter.format(weekStart.date))
      previousMonth = month
    } else {
      months.push('')
    }
  }

  const weekdays = raw
    .slice(0, ROWS_PER_WEEK)
    .map((item) => weekdayFormatter.format(item.date))

  const builtCells: HeatmapCell[] = raw.map((item) => ({
    dateKey: item.dateKey,
    seconds: item.seconds,
    level: getLevel(item.seconds, max),
    formattedDate: fullFormatter.format(item.date),
  }))

  return {
    cells: builtCells,
    monthLabels: months,
    rowLabels: weekdays,
    activeDays: active,
    totalSeconds: sum,
  }
}

export function ActivityHeatmap({ dailyRecords }: ActivityHeatmapProps) {
  const [activeCell, setActiveCell] = useState<HeatmapCell | null>(null)

  const { cells, monthLabels, rowLabels, activeDays, totalSeconds } = useMemo(
    () => buildHeatmapData(dailyRecords),
    [dailyRecords],
  )

  return (
    <Card className="bg-[var(--surface-container-low)] ring-1 ring-[var(--outline-variant)]/40">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="text-[var(--on-surface)]">
            12-Week Activity
          </CardTitle>
          <CardDescription>
            Daily browsing intensity over the past 84 days
          </CardDescription>
        </div>

        <div
          className="tabular-nums min-h-[28px] rounded-[var(--radius-full)] bg-[var(--surface-container-high)] px-3 py-1 text-xs font-medium text-[var(--on-surface)]"
          aria-live="polite"
        >
          {activeCell
            ? `${activeCell.formattedDate} · ${formatDuration(activeCell.seconds)}`
            : activeDays === 0
              ? `No activity in the last ${TOTAL_DAYS} days`
              : `${activeDays} of ${TOTAL_DAYS} days active · ${formatDuration(totalSeconds)}`}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="overflow-x-auto pb-1">
          <div className="inline-grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-1.5">
            <div aria-hidden="true" />
            <div
              className="grid grid-cols-12 gap-1.5 text-[11px] text-[var(--on-surface-variant)]"
              aria-hidden="true"
            >
              {monthLabels.map((label, idx) => (
                <span key={idx} className="relative h-4 w-4 sm:w-5">
                  {label && (
                    <span className="absolute top-0 left-0 whitespace-nowrap">
                      {label}
                    </span>
                  )}
                </span>
              ))}
            </div>

            <div
              className="grid grid-rows-7 gap-1.5 pr-1 text-[11px] text-[var(--on-surface-variant)]"
              aria-hidden="true"
            >
              {rowLabels.map((label, idx) => (
                <span
                  key={idx}
                  className="flex h-4 items-center justify-end leading-none sm:h-5"
                >
                  {idx % 2 === 1 ? label : ''}
                </span>
              ))}
            </div>

            <div
              className="grid grid-flow-col grid-cols-12 grid-rows-7 gap-1.5"
              role="group"
              aria-label="12-week browsing activity heatmap"
              onMouseLeave={() => setActiveCell(null)}
            >
              {cells.map((cell) => {
                const label = `${cell.formattedDate}: ${formatDuration(cell.seconds)}`
                const isSelected = activeCell?.dateKey === cell.dateKey

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    title={label}
                    aria-label={label}
                    onMouseEnter={() => setActiveCell(cell)}
                    onFocus={() => setActiveCell(cell)}
                    onBlur={() => setActiveCell(null)}
                    className={`h-4 w-4 rounded-[4px] transition-transform focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--primary)] sm:h-5 sm:w-5 ${
                      isSelected ? 'scale-110 ring-1 ring-[var(--on-surface)]/30' : ''
                    }`}
                    style={{ backgroundColor: HEATMAP_BG[cell.level] }}
                  />
                )
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5 text-[11px] text-[var(--on-surface-variant)]">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((level) => (
            <span
              key={level}
              className="h-3 w-3 rounded-[3px]"
              style={{ backgroundColor: HEATMAP_BG[level] }}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  )
}
