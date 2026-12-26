import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDuration } from '../../../lib/format'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`

function HourAxis() {
  return (
    <div className="flex justify-between text-xs text-[var(--on-surface-variant)] tabular-nums">
      {[0, 6, 12, 18, 23].map((hour) => (
        <span key={hour}>{hourLabel(hour)}</span>
      ))}
    </div>
  )
}

function HourlyChart({ hours }: { hours: number[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[var(--on-surface)]">By hour</CardTitle>
        <CardDescription>Active time in each hour of this day.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-end gap-2">
        <div className="flex h-32 items-end gap-1">
          {hours.map((seconds, hour) => {
            const label = `${hourLabel(hour)}: ${formatDuration(seconds)}`
            return (
              <span key={hour} role="img" aria-label={label} title={label} className="flex h-full flex-1 items-end">
                <span
                  className="block w-full rounded-t-[4px] bg-[var(--chart-1)]"
                  style={{ height: `${Math.min(100, (seconds / 3600) * 100)}%` }}
                />
              </span>
            )
          })}
        </div>
        <HourAxis />
      </CardContent>
    </Card>
  )
}

function WeekdayHeatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat())
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[var(--on-surface)]">Weekday and hour</CardTitle>
        <CardDescription>When you usually browse, across the whole log.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {grid.map((row, day) => (
          <div key={WEEKDAYS[day]} className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-xs text-[var(--on-surface-variant)]">{WEEKDAYS[day]}</span>
            <div className="grid flex-1 grid-cols-[repeat(24,minmax(0,1fr))] gap-px">
              {row.map((seconds, hour) => {
                const label = `${WEEKDAYS[day]} ${hourLabel(hour)}: ${formatDuration(seconds)}`
                return (
                  <span
                    key={hour}
                    role="img"
                    aria-label={label}
                    title={label}
                    className="h-4 rounded-[2px]"
                    style={{
                      backgroundColor: `var(--heatmap-${seconds > 0 ? Math.ceil((seconds / max) * 4) : 0})`,
                    }}
                  />
                )
              })}
            </div>
          </div>
        ))}
        <div className="pl-10">
          <HourAxis />
        </div>
      </CardContent>
    </Card>
  )
}

export function HourCharts({ hours, grid }: { hours: number[]; grid: number[][] }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <HourlyChart hours={hours} />
      <WeekdayHeatmap grid={grid} />
    </div>
  )
}
