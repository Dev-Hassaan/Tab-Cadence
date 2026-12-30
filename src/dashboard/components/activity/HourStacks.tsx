import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { useEntranceAnimation } from '../../../hooks/useEntranceAnimation'
import { hourlyBySite } from '../../../lib/activity'
import { formatDuration } from '../../../lib/format'
import { OTHER_COLOR, siteColor } from '../../../lib/siteColor'
import type { SessionEntry } from '../../../types/tracking'
import { busyRange, hourLabel } from './hours'

/** Each hour of the day, split by the sites used in it. */
export function HourStacks({ dateKey, entries }: { dateKey: string; entries: SessionEntry[] }) {
  const animate = useEntranceAnimation(dateKey)
  const sites = useMemo(() => hourlyBySite(entries), [entries])
  const totals = Array.from({ length: 24 }, (_, hour) =>
    sites.reduce((sum, site) => sum + site.hours[hour], 0),
  )
  const [from, to] = busyRange(totals)
  // Domains hold dots, which the chart would read as a path, so the keys are numbers.
  const data = Array.from({ length: to - from }, (_, i) => ({
    hour: hourLabel(from + i),
    ...Object.fromEntries(sites.map((site, n) => [`s${n}`, site.hours[from + i]])),
  }))
  const colors = sites.map((site) => (site.name === 'Other' ? OTHER_COLOR : siteColor(site.name)))
  const config: ChartConfig = Object.fromEntries(
    sites.map((site, n) => [`s${n}`, { label: site.name, color: colors[n] }]),
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[var(--on-surface)]">Hour by hour</CardTitle>
        <CardDescription>Each hour of this day, split by site.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-end gap-3">
        <ChartContainer
          config={config}
          className="aspect-auto h-52 w-full short:h-32"
          aria-label="Stacked bar chart of active time per site in each hour of this day"
        >
          <BarChart data={data} margin={{ left: 4, right: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="hour" tickLine={false} axisLine={false} minTickGap={16} />
            <YAxis hide domain={[0, 3600]} />
            <ChartTooltip
              content={(props) => (
                <ChartTooltipContent
                  active={props.active}
                  label={props.label}
                  payload={props.payload?.filter((item) => Number(item.value) > 0)}
                  formatter={(value, name, item) => (
                    <span className="flex w-full items-center gap-2">
                      <span
                        className="size-2.5 rounded-[2px]"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="flex-1">{config[String(name)]?.label}</span>
                      <span className="font-medium tabular-nums">
                        {formatDuration(Number(value))}
                      </span>
                    </span>
                  )}
                />
              )}
            />
            {sites.map((site, n) => (
              <Bar
                key={`${animate ? dateKey : 'still'}-${site.name}`}
                dataKey={`s${n}`}
                stackId="hour"
                fill={colors[n]}
                stroke="var(--surface-container-low)"
                strokeWidth={2}
                radius={5}
                isAnimationActive={animate}
                animationDuration={450}
              />
            ))}
          </BarChart>
        </ChartContainer>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--on-surface-variant)]">
          {sites.map((site, n) => (
            <li key={site.name} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: colors[n] }} />
              {site.name}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
