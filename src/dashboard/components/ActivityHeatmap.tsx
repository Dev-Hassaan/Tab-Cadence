import { motion, useReducedMotion } from 'framer-motion'
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select'
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation'
import { formatDuration, formatFullDate, getLocalDateKey } from '../../lib/format'
import type { DailyRecord } from '../../types/tracking'

export interface ActivityHeatmapProps {
  dailyRecords: Record<string, DailyRecord>
}

interface HeatmapCell {
  dateKey: string
  seconds: number
  level: 0 | 1 | 2 | 3 | 4
  formattedDate: string
  inRange: boolean
}

const HEATMAP_BG: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'var(--heatmap-0)',
  1: 'var(--heatmap-1)',
  2: 'var(--heatmap-2)',
  3: 'var(--heatmap-3)',
  4: 'var(--heatmap-4)',
}

const WEEKDAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''] as const

const describeTime = (seconds: number) =>
  seconds > 0 ? formatDuration(seconds) : 'No activity'

/** How far each arrow key moves: up and down by a day, left and right by a week. */
const ARROW_STEPS: Record<string, number> = {
  ArrowUp: -1,
  ArrowDown: 1,
  ArrowLeft: -7,
  ArrowRight: 7,
}

function getLevel(seconds: number, maxSeconds: number): 0 | 1 | 2 | 3 | 4 {
  if (seconds <= 0 || maxSeconds <= 0) return 0
  const ratio = seconds / maxSeconds
  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3
  return 4
}

function getRangeBounds(range: string): {
  rangeStart: Date
  rangeEnd: Date
  description: string
} {
  const today = new Date()
  today.setHours(12, 0, 0, 0)

  if (range.startsWith('year-')) {
    const year = Number(range.slice(5))
    if (Number.isInteger(year) && year >= 2000 && year <= 2100) {
      return {
        rangeStart: new Date(year, 0, 1, 12, 0, 0, 0),
        rangeEnd: new Date(year, 11, 31, 12, 0, 0, 0),
        description: `Daily browsing intensity across ${year}`,
      }
    }
  }

  if (range === '6m') {
    const start = new Date(today)
    start.setDate(today.getDate() - 181)
    return {
      rangeStart: start,
      rangeEnd: today,
      description: 'Daily browsing intensity over the last 6 months',
    }
  }

  const start = new Date(today)
  start.setDate(today.getDate() - 364)
  return {
    rangeStart: start,
    rangeEnd: today,
    description: 'Daily browsing intensity over the last 12 months',
  }
}

function buildRangeOptions(dailyRecords: Record<string, DailyRecord>) {
  const currentYear = new Date().getFullYear()
  const years = new Set<number>([currentYear])

  for (const dateKey of Object.keys(dailyRecords)) {
    const match = /^(\d{4})-\d{2}-\d{2}$/.exec(dateKey)
    if (match) {
      const year = Number(match[1])
      if (year >= 2000 && year <= currentYear) {
        years.add(year)
      }
    }
  }

  const sortedYears = Array.from(years).sort((a, b) => b - a)
  return [
    { value: '1y', label: 'Last 12 Months' },
    { value: '6m', label: 'Last 6 Months' },
    ...sortedYears.map((year) => ({
      value: `year-${year}`,
      label: String(year),
    })),
  ]
}

function buildHeatmapData(
  dailyRecords: Record<string, DailyRecord>,
  range: string,
) {
  const { rangeStart, rangeEnd, description } = getRangeBounds(range)

  // Snap grid start back to Sunday and grid end forward to Saturday.
  const gridStart = new Date(rangeStart)
  gridStart.setDate(rangeStart.getDate() - rangeStart.getDay())
  const gridEnd = new Date(rangeEnd)
  gridEnd.setDate(rangeEnd.getDate() + (6 - rangeEnd.getDay()))

  const rangeStartKey = getLocalDateKey(rangeStart)
  const rangeEndKey = getLocalDateKey(rangeEnd)

  const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'short' })

  const raw: Array<{
    dateKey: string
    seconds: number
    date: Date
    inRange: boolean
  }> = []

  let max = 0
  let active = 0
  let sum = 0
  let totalInRangeDays = 0

  const cursor = new Date(gridStart)
  while (cursor <= gridEnd) {
    const date = new Date(cursor)
    const dateKey = getLocalDateKey(date)
    const inRange = dateKey >= rangeStartKey && dateKey <= rangeEndKey
    const seconds = inRange
      ? Math.max(0, Math.floor(dailyRecords[dateKey]?.totalSeconds ?? 0))
      : 0

    if (inRange) {
      totalInRangeDays += 1
      if (seconds > max) max = seconds
      if (seconds > 0) active += 1
      sum += seconds
    }

    raw.push({ dateKey, seconds, date, inRange })
    cursor.setDate(cursor.getDate() + 1)
  }

  const weekCount = Math.ceil(raw.length / 7)
  const months: string[] = []
  let previousMonth = -1
  let lastLabelWeek = -10

  for (let week = 0; week < weekCount; week += 1) {
    const slice = raw.slice(week * 7, week * 7 + 7)
    const anchor = slice.find((item) => item.inRange && item.date.getDate() <= 7) ??
      (week === 0 ? slice.find((item) => item.inRange) : undefined)
    const month = anchor ? anchor.date.getMonth() : -1

    if (anchor && month !== previousMonth && week - lastLabelWeek >= 3) {
      months.push(monthFormatter.format(anchor.date))
      previousMonth = month
      lastLabelWeek = week
    } else {
      months.push('')
    }
  }

  const cells: HeatmapCell[] = raw.map((item) => ({
    dateKey: item.dateKey,
    seconds: item.seconds,
    level: item.inRange ? getLevel(item.seconds, max) : 0,
    formattedDate: formatFullDate(item.date),
    inRange: item.inRange,
  }))

  return {
    cells,
    weekCount,
    monthLabels: months,
    activeDays: active,
    totalInRangeDays,
    totalSeconds: sum,
    description,
  }
}

export function ActivityHeatmap({ dailyRecords }: ActivityHeatmapProps) {
  const [range, setRange] = useState<string>('1y')
  const [activeCell, setActiveCell] = useState<HeatmapCell | null>(null)

  const rangeOptions = useMemo(() => buildRangeOptions(dailyRecords), [dailyRecords])
  const selectedLabel = rangeOptions.find((o) => o.value === range)?.label ?? 'Last 12 Months'
  const { cells, weekCount, monthLabels, activeDays, totalInRangeDays, totalSeconds, description } =
    useMemo(() => buildHeatmapData(dailyRecords, range), [dailyRecords, range])

  const reduceMotion = useReducedMotion()
  const isFirstView = useEntranceAnimation('heatmap')

  // The grid is one Tab stop; arrow keys move within it.
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const inRangeCells = cells.filter((cell) => cell.inRange)
  const todayKey = getLocalDateKey()
  const tabStop =
    inRangeCells.find((cell) => cell.dateKey === focusKey)?.dateKey ??
    inRangeCells.find((cell) => cell.dateKey === todayKey)?.dateKey ??
    inRangeCells.at(-1)?.dateKey

  // On narrow screens the grid scrolls, so start at the most recent weeks.
  const scrollerRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (scroller) scroller.scrollLeft = scroller.scrollWidth
  }, [range])

  // The floating label above the square under the pointer or keyboard focus.
  const [tooltip, setTooltip] = useState<{ x: number; y: number } | null>(null)
  const showCell = (cell: HeatmapCell, square: HTMLElement) => {
    const area = scrollerRef.current?.parentElement?.getBoundingClientRect()
    if (!area) return
    const box = square.getBoundingClientRect()
    const x = box.left + box.width / 2 - area.left
    setTooltip({ x: Math.min(Math.max(x, 96), area.width - 96), y: box.top - area.top })
    setActiveCell(cell)
  }
  const hideCell = () => {
    setTooltip(null)
    setActiveCell(null)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = ARROW_STEPS[event.key]
    if (!step) return
    event.preventDefault()
    const from = (event.target as HTMLElement).dataset.date
    const next = cells[cells.findIndex((cell) => cell.dateKey === from) + step]
    if (!next?.inRange) return
    event.currentTarget.querySelector<HTMLElement>(`[data-date="${next.dateKey}"]`)?.focus()
  }

  const isCompact = weekCount <= 30
  const gridGapClass = isCompact ? 'gap-1.5' : 'gap-[3px]'
  const gridMinWidthClass = isCompact ? 'min-w-[460px]' : 'min-w-[680px]'
  const cellRadiusClass = isCompact ? 'rounded-[4px]' : 'rounded-[3px]'

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="text-[var(--on-surface)]">
            Activity Heatmap
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="tabular-nums min-h-[28px] rounded-[var(--radius-full)] bg-[var(--surface-container-high)] px-3 py-1 text-xs font-medium text-[var(--on-surface)]"
            aria-live="polite"
          >
            {activeCell
              ? `${activeCell.formattedDate} · ${describeTime(activeCell.seconds)}`
              : activeDays === 0
                ? `No activity in ${selectedLabel}`
                : `${activeDays} of ${totalInRangeDays} days active · ${formatDuration(totalSeconds)}`}
          </div>

          <Select
            value={range}
            onValueChange={(value) => {
              if (value) {
                setRange(value)
                hideCell()
              }
            }}
          >
            <SelectTrigger
              aria-label="Select heatmap timeframe"
              className="h-8 min-w-[144px] rounded-[var(--radius-full)] bg-[var(--surface-container)] px-3 text-xs font-medium text-[var(--on-surface)]"
            >
              <SelectValue>{selectedLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              {rangeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="relative">
        {tooltip && activeCell && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+6px)] rounded-[var(--radius-sm)] border border-[var(--outline-variant)]/50 bg-[var(--surface-container-lowest)] px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg"
            style={{ left: tooltip.x, top: tooltip.y }}
          >
            <p className="text-[var(--on-surface-variant)]">{activeCell.formattedDate}</p>
            <p className="font-medium tabular-nums text-[var(--on-surface)]">
              {describeTime(activeCell.seconds)}
            </p>
          </div>
        )}
        <div ref={scrollerRef} className="w-full overflow-x-auto px-1 pt-0.5 pb-1" onScroll={hideCell}>
          <motion.div
            key={range}
            initial={reduceMotion ? false : { opacity: 0.35 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={`grid w-full grid-cols-[28px_minmax(0,1fr)] gap-x-2 gap-y-1.5 ${gridMinWidthClass}`}
          >
            <div aria-hidden="true" />
            <div
              className={`grid text-[11px] text-[var(--on-surface-variant)] ${gridGapClass}`}
              style={{
                gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))`,
              }}
              aria-hidden="true"
            >
              {monthLabels.map((label, idx) => (
                <span key={idx} className="relative h-4">
                  {label && (
                    <span className="absolute top-0 left-0 whitespace-nowrap leading-none">
                      {label}
                    </span>
                  )}
                </span>
              ))}
            </div>

            <div
              className={`grid grid-rows-7 pr-0.5 text-[10px] text-[var(--on-surface-variant)] ${gridGapClass}`}
              aria-hidden="true"
            >
              {WEEKDAY_LABELS.map((label, idx) => (
                <span
                  key={idx}
                  className="flex items-center justify-end leading-none"
                >
                  {label}
                </span>
              ))}
            </div>

            <div
              className={`grid grid-flow-col grid-rows-7 ${gridGapClass}`}
              style={{
                gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))`,
              }}
              role="group"
              aria-label={`Browsing activity heatmap for ${selectedLabel}. Use arrow keys to move between days.`}
              onKeyDown={handleKeyDown}
              onMouseLeave={hideCell}
            >
              {cells.map((cell, index) => {
                if (!cell.inRange) {
                  return (
                    <span
                      key={cell.dateKey}
                      className="aspect-square w-full"
                      aria-hidden="true"
                    />
                  )
                }

                const label = `${cell.formattedDate}: ${describeTime(cell.seconds)}`
                const isSelected = activeCell?.dateKey === cell.dateKey

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    data-date={cell.dateKey}
                    tabIndex={cell.dateKey === tabStop ? 0 : -1}
                    aria-label={label}
                    onMouseEnter={(event) => showCell(cell, event.currentTarget)}
                    onFocus={(event) => {
                      showCell(cell, event.currentTarget)
                      setFocusKey(cell.dateKey)
                    }}
                    onBlur={hideCell}
                    className={`aspect-square w-full cursor-pointer transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--primary)] ${cellRadiusClass} ${
                      isSelected ? 'scale-110 ring-1 ring-[var(--on-surface)]/40' : ''
                    }`}
                    style={{
                      backgroundColor: HEATMAP_BG[cell.level],
                      // A wave from left to right, the first time the grid is shown.
                      animation: isFirstView
                        ? `heatmap-wave 0.2s ease-out ${(Math.floor(index / 7) / weekCount) * 0.2}s backwards`
                        : undefined,
                    }}
                  />
                )
              })}
            </div>
          </motion.div>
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
