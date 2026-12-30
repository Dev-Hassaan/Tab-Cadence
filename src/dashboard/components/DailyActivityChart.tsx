import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from 'recharts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '../../components/ui/chart'
import type { DailyRecord } from '../../types/tracking'
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation'
import { axisTicks, formatDuration, formatFullDate, parseDateKey, recentDateKeys } from '../../lib/format'
import type { Period } from '../../lib/period'
import { averageTracked } from '../../lib/summary'

export interface DailyActivityChartProps {
  dailyRecords: Record<string, DailyRecord>
  period: Period
  onSelectDay: (dateKey: string) => void
}

interface ChartPoint {
  dateKey: string
  shortLabel: string
  fullDate: string
  seconds: number
}

const CHART_CONFIG = {
  seconds: {
    label: 'Active time',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig

function buildChartPoints(
  dailyRecords: Record<string, DailyRecord>,
  keys: string[],
): { points: ChartPoint[]; periodTotalSeconds: number } {
  const shortFormatter = new Intl.DateTimeFormat(
    undefined,
    keys.length <= 7 ? { weekday: 'short', day: 'numeric' } : { month: 'numeric', day: 'numeric' },
  )
  let sum = 0
  const points = keys.map((dateKey) => {
    const day = parseDateKey(dateKey)
    const seconds = Math.max(0, Math.floor(dailyRecords[dateKey]?.totalSeconds ?? 0))
    sum += seconds
    return { dateKey, shortLabel: shortFormatter.format(day), fullDate: formatFullDate(day), seconds }
  })

  return { points, periodTotalSeconds: sum }
}

export function DailyActivityChart({
  dailyRecords,
  period,
  onSelectDay,
}: DailyActivityChartProps) {
  const shouldAnimate = useEntranceAnimation(period.key)
  // One bar says little, so "Today" is shown within its week.
  const keys = period.timeframe === 'today' ? recentDateKeys(7) : period.keys
  const dayCount = keys.length

  const { points, periodTotalSeconds } = useMemo(
    () => buildChartPoints(dailyRecords, keys),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dailyRecords, period.key],
  )
  const average = averageTracked(points.map((point) => point.seconds))
  // The badge speaks for the chosen period, so on Today it is today alone.
  const isToday = period.timeframe === 'today'
  const badgeSeconds = isToday ? (points.at(-1)?.seconds ?? 0) : periodTotalSeconds

  const ticks = axisTicks(Math.max(...points.map((point) => point.seconds)))

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
        <div>
          <CardTitle className="text-[var(--on-surface)]">Daily Activity</CardTitle>
          <CardDescription>
            {isToday ? 'Today next to the 6 days before' : `${dayCount} days`}. Click a bar to see that day.
          </CardDescription>
        </div>
        <div className="tabular-nums max-w-full rounded-[var(--radius-full)] bg-[var(--surface-container-high)] px-2.5 py-1 text-xs font-medium text-[var(--on-surface)]">
          {formatDuration(badgeSeconds)}
          {average > 0 && (
            <span className="hidden text-[var(--on-surface-variant)] sm:inline">
              {' '}
              · dashed: {formatDuration(average)} a day
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        <ChartContainer
          config={CHART_CONFIG}
          initialDimension={{ width: 640, height: 260 }}
          // Bars are redrawn on each live tick, so clicks land on the chart behind them.
          className="aspect-auto h-full min-h-[175px] w-full cursor-pointer sm:min-h-[260px] short:h-[160px] short:min-h-[160px] [&_.recharts-bar-rectangle]:pointer-events-none"
          aria-label={`Bar chart showing daily active browsing time over the last ${dayCount} days`}
        >
          <BarChart
            data={points}
            onClick={(state) => {
              if (typeof state.activeLabel === 'string') onSelectDay(state.activeLabel)
            }}
            margin={{ top: 8, right: 8, left: -4, bottom: 0 }}
            barCategoryGap={dayCount > 60 ? 0 : '10%'}
          >
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 3"
              stroke="var(--outline-variant)"
              strokeOpacity={0.45}
            />
            <XAxis
              dataKey="dateKey"
              tickFormatter={(key: string) => {
                const label = points.find((point) => point.dateKey === key)?.shortLabel ?? ''
                if (dayCount <= 7 && typeof window !== 'undefined' && window.innerWidth < 640) {
                  return label.replace(/^\d+\s+/, '').replace(/\s+\d+$/, '')
                }
                return label
              }}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={dayCount > 7 ? 20 : 6}
              interval={dayCount > 7 ? 'preserveStartEnd' : 0}
              tick={{ fill: 'var(--on-surface-variant)', fontSize: 11 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={48}
              ticks={ticks}
              domain={[0, ticks[ticks.length - 1]]}
              tickFormatter={(value: number) => (value ? formatDuration(value) : '0')}
              tick={{ fill: 'var(--on-surface-variant)', fontSize: 11 }}
            />
            <ChartTooltip
              cursor={{ fill: 'var(--surface-container-high)', opacity: 0.6 }}
              content={
                <ChartTooltipContent
                  indicator="dot"
                  labelFormatter={(_, payload) => {
                    const point = payload?.[0]?.payload as ChartPoint | undefined
                    return point?.fullDate ?? ''
                  }}
                  formatter={(value) => {
                    const seconds = Number(value ?? 0)
                    return (
                      <div className="flex w-full items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                            style={{ backgroundColor: 'var(--chart-1)' }}
                            aria-hidden="true"
                          />
                          <span className="text-[var(--on-surface-variant)]">
                            Active time
                          </span>
                        </div>
                        <span className="tabular-nums font-medium text-[var(--on-surface)]">
                          {formatDuration(seconds)}
                        </span>
                      </div>
                    )
                  }}
                />
              }
            />
            <Bar
              key={period.key}
              dataKey="seconds"
              fill="var(--color-seconds)"
              radius={dayCount > 60 ? 0 : [6, 6, 0, 0]}
              maxBarSize={dayCount <= 7 ? 42 : 16}
              isAnimationActive={shouldAnimate}
              animationBegin={0}
              animationDuration={420}
              animationEasing="ease-out"
            />
            {average > 0 && dayCount > 1 && (
              <ReferenceLine
                y={average}
                stroke="var(--on-surface-variant)"
                strokeDasharray="6 4"
              />
            )}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
