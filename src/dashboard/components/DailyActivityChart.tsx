import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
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
import { axisTicks, formatDuration, formatFullDate, getLocalDateKey } from '../../lib/format'
import type { Timeframe } from './KpiCards'

export interface DailyActivityChartProps {
  dailyRecords: Record<string, DailyRecord>
  timeframe: Timeframe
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
  dayCount: number,
): { points: ChartPoint[]; periodTotalSeconds: number } {
  const today = new Date()
  today.setHours(12, 0, 0, 0)

  const shortFormatter = new Intl.DateTimeFormat(
    undefined,
    dayCount === 7
      ? { weekday: 'short', day: 'numeric' }
      : { month: 'numeric', day: 'numeric' },
  )
  const items: ChartPoint[] = []
  let sum = 0

  for (let offset = dayCount - 1; offset >= 0; offset -= 1) {
    const day = new Date(today)
    day.setDate(today.getDate() - offset)
    const dateKey = getLocalDateKey(day)
    const seconds = Math.max(0, Math.floor(dailyRecords[dateKey]?.totalSeconds ?? 0))
    sum += seconds
    items.push({
      dateKey,
      shortLabel: shortFormatter.format(day),
      fullDate: formatFullDate(day),
      seconds,
    })
  }

  return { points: items, periodTotalSeconds: sum }
}

export function DailyActivityChart({
  dailyRecords,
  timeframe,
}: DailyActivityChartProps) {
  const shouldAnimate = useEntranceAnimation(timeframe)
  const dayCount = timeframe === '30d' ? 30 : 7

  const { points, periodTotalSeconds } = useMemo(
    () => buildChartPoints(dailyRecords, dayCount),
    [dailyRecords, dayCount],
  )

  const ticks = axisTicks(Math.max(...points.map((point) => point.seconds)))

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-[var(--on-surface)]">Daily Activity</CardTitle>
          <CardDescription>
            Last {dayCount} days of local browsing time
          </CardDescription>
        </div>
        <div className="tabular-nums shrink-0 rounded-[var(--radius-full)] bg-[var(--surface-container-high)] px-2.5 py-1 text-xs font-medium text-[var(--on-surface)]">
          {formatDuration(periodTotalSeconds)}
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        <ChartContainer
          config={CHART_CONFIG}
          initialDimension={{ width: 640, height: 260 }}
          className="aspect-auto h-full min-h-[260px] w-full"
          aria-label={`Bar chart showing daily active browsing time over the last ${dayCount} days`}
        >
          <BarChart
            data={points}
            margin={{ top: 8, right: 8, left: -4, bottom: 0 }}
          >
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 3"
              stroke="var(--outline-variant)"
              strokeOpacity={0.45}
            />
            <XAxis
              dataKey="shortLabel"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={dayCount === 30 ? 20 : 8}
              interval={dayCount === 30 ? 'preserveStartEnd' : 0}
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
              key={timeframe}
              dataKey="seconds"
              fill="var(--color-seconds)"
              radius={[6, 6, 0, 0]}
              maxBarSize={dayCount === 7 ? 42 : 16}
              isAnimationActive={shouldAnimate}
              animationBegin={0}
              animationDuration={420}
              animationEasing="ease-out"
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
