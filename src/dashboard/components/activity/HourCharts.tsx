import { useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { useEntranceAnimation } from '../../../hooks/useEntranceAnimation'
import { dailyRhythm, hourlySeconds } from '../../../lib/activity'
import { formatDuration } from '../../../lib/format'
import type { SessionEntry, SessionLog } from '../../../types/tracking'

const DAYS = ['All week', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`
const chartConfig = { seconds: { label: 'Active', color: 'var(--chart-1)' } } satisfies ChartConfig

const tooltip = (
  <ChartTooltip
    content={
      <ChartTooltipContent
        formatter={(value) => (
          <span className="font-medium tabular-nums">{formatDuration(Number(value))} active</span>
        )}
      />
    }
  />
)

/** The hours with anything in them, plus one quiet hour on each side. */
function busyRange(hours: number[]) {
  const first = hours.findIndex((value) => value > 0)
  if (first < 0) return [0, 24]
  const last = hours.findLastIndex((value) => value > 0)
  return [Math.max(0, first - 1), Math.min(24, last + 2)]
}

const toPoints = (hours: number[], [from, to]: number[]) =>
  hours.slice(from, to).map((value, i) => ({ hour: hourLabel(from + i), seconds: value }))

function HourlyChart({ dateKey, entries }: { dateKey: string; entries: SessionEntry[] }) {
  const animate = useEntranceAnimation(dateKey)
  const hours = useMemo(() => hourlySeconds(entries), [entries])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[var(--on-surface)]">By hour</CardTitle>
        <CardDescription>Active time in each hour of this day.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-end">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-52 w-full"
          aria-label="Bar chart of active time in each hour of this day"
        >
          <BarChart data={toPoints(hours, busyRange(hours))} margin={{ left: 4, right: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="hour" tickLine={false} axisLine={false} minTickGap={16} />
            <YAxis hide domain={[0, 3600]} />
            {tooltip}
            <Bar
              key={animate ? dateKey : 'still'}
              dataKey="seconds"
              fill="var(--color-seconds)"
              radius={[6, 6, 0, 0]}
              isAnimationActive={animate}
              animationDuration={400}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

function DailyRhythm({ log }: { log: SessionLog }) {
  const [day, setDay] = useState(0)
  const animate = useEntranceAnimation(String(day))
  const rhythm = useMemo(() => dailyRhythm(log), [log])
  const hours = rhythm[day]
  const peak = Math.max(...hours)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[var(--on-surface)]">Daily rhythm</CardTitle>
        <CardDescription aria-live="polite">
          {peak > 0
            ? `Busiest around ${hourLabel(hours.indexOf(peak))}, on an average day.`
            : 'Nothing logged on this weekday yet.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-end gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Weekday">
          {DAYS.map((name, index) => (
            <button
              key={name}
              type="button"
              aria-pressed={day === index}
              onClick={() => setDay(index)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${day === index ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'bg-[var(--surface-container-high)] text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]'}`}
            >
              {name}
            </button>
          ))}
        </div>
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-40 w-full"
          aria-label="Curve of average active time by hour of day"
        >
          {/* The same hours for every weekday, so switching days compares fairly. */}
          <AreaChart
            data={toPoints(hours, busyRange(rhythm[0]))}
            margin={{ top: 8, left: 4, right: 4 }}
          >
            <CartesianGrid vertical={false} />
            <XAxis dataKey="hour" tickLine={false} axisLine={false} minTickGap={16} />
            <YAxis hide domain={[0, 'dataMax']} />
            {tooltip}
            <Area
              key={day}
              type="monotone"
              dataKey="seconds"
              stroke="var(--color-seconds)"
              strokeWidth={3}
              fill="var(--color-seconds)"
              fillOpacity={0.15}
              isAnimationActive={animate}
              animationDuration={450}
              activeDot={{ r: 6 }}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

export function HourCharts(props: { dateKey: string; entries: SessionEntry[]; log: SessionLog }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <HourlyChart dateKey={props.dateKey} entries={props.entries} />
      <DailyRhythm log={props.log} />
    </div>
  )
}
