import { useEffect, useMemo, useState } from 'react'
import { Cell, Pie, PieChart } from 'recharts'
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
import type { DomainStats } from '../../types/tracking'
import type { Timeframe } from './KpiCards'

export interface TopSitesDonutProps {
  domains: Record<string, DomainStats>
  totalSeconds: number
  timeframe?: Timeframe
}

interface SliceItem {
  key: string
  name: string
  seconds: number
  percent: number
  fill: string
}

const SLICE_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const

const OTHER_COLOR = 'var(--chart-6)'

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
  if (minutes > 0) return `${minutes}m`
  return `${safe}s`
}

export function TopSitesDonut({
  domains,
  totalSeconds,
  timeframe = '7d',
}: TopSitesDonutProps) {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [settledKey, setSettledKey] = useState<string | null>(null)
  const animKey = timeframe
  const shouldAnimate = !prefersReducedMotion && settledKey !== animKey

  useEffect(() => {
    if (prefersReducedMotion) return
    const timer = window.setTimeout(() => setSettledKey(animKey), 550)
    return () => window.clearTimeout(timer)
  }, [animKey, prefersReducedMotion])

  const { slices, chartConfig, effectiveTotal } = useMemo(() => {
    const sorted = Object.values(domains)
      .filter((entry) => entry.seconds > 0)
      .toSorted((a, b) => b.seconds - a.seconds)

    const computedTotal =
      totalSeconds > 0
        ? totalSeconds
        : sorted.reduce((sum, entry) => sum + entry.seconds, 0)

    if (sorted.length === 0 || computedTotal <= 0) {
      return {
        slices: [] as SliceItem[],
        chartConfig: {} as ChartConfig,
        effectiveTotal: 0,
      }
    }

    const topFive = sorted.slice(0, 5)
    const rest = sorted.slice(5)
    const otherSeconds = rest.reduce((sum, entry) => sum + entry.seconds, 0)

    const items: SliceItem[] = topFive.map((entry, idx) => ({
      key: `site-${idx}`,
      name: entry.domain,
      seconds: entry.seconds,
      percent: Math.round((entry.seconds / computedTotal) * 100),
      fill: SLICE_COLORS[idx] ?? OTHER_COLOR,
    }))

    if (otherSeconds > 0) {
      items.push({
        key: 'other',
        name: 'Other',
        seconds: otherSeconds,
        percent: Math.round((otherSeconds / computedTotal) * 100),
        fill: OTHER_COLOR,
      })
    }

    const config: ChartConfig = {}
    for (const item of items) {
      config[item.key] = {
        label: item.name,
        color: item.fill,
      }
    }

    return {
      slices: items,
      chartConfig: config,
      effectiveTotal: computedTotal,
    }
  }, [domains, totalSeconds])

  return (
    <Card className="bg-[var(--surface-container-low)] ring-1 ring-[var(--outline-variant)]/40">
      <CardHeader>
        <CardTitle className="text-[var(--on-surface)]">Top Sites</CardTitle>
        <CardDescription>Share of active time across domains</CardDescription>
      </CardHeader>
      <CardContent>
        {slices.length === 0 ? (
          <div className="flex h-[260px] flex-col items-center justify-center gap-3 text-center">
            <div
              className="flex h-36 w-36 items-center justify-center rounded-full border-[18px] border-[var(--surface-container-highest)]"
              aria-hidden="true"
            >
              <span className="tabular-nums text-sm font-semibold text-[var(--on-surface-variant)]">
                0m
              </span>
            </div>
            <p className="text-xs text-[var(--on-surface-variant)]">
              No tracked sites in this period yet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="relative h-[184px] w-[184px] shrink-0">
              <ChartContainer
                config={chartConfig}
                initialDimension={{ width: 184, height: 184 }}
                className="aspect-square h-[184px] w-[184px]"
                aria-label="Donut chart showing share of active time for top domains"
              >
                <PieChart>
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        hideLabel
                        formatter={(value, _name, item) => {
                          const entry = item.payload as SliceItem | undefined
                          const seconds = Number(value ?? 0)
                          return (
                            <div className="flex w-full items-center justify-between gap-4">
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: entry?.fill ?? 'var(--chart-1)',
                                  }}
                                  aria-hidden="true"
                                />
                                <span className="truncate text-[var(--on-surface)]">
                                  {entry?.name ?? ''}
                                </span>
                              </div>
                              <span className="tabular-nums shrink-0 font-medium text-[var(--on-surface)]">
                                {formatDuration(seconds)} ({entry?.percent ?? 0}%)
                              </span>
                            </div>
                          )
                        }}
                      />
                    }
                  />
                  <Pie
                    key={animKey}
                    data={slices}
                    dataKey="seconds"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    startAngle={90}
                    endAngle={-270}
                    innerRadius={56}
                    outerRadius={84}
                    cornerRadius={4}
                    paddingAngle={slices.length > 1 ? 2 : 0}
                    stroke="none"
                    strokeWidth={0}
                    isAnimationActive={shouldAnimate}
                    animationBegin={0}
                    animationDuration={450}
                    animationEasing="ease-out"
                  >
                    {slices.map((slice) => (
                      <Cell
                        key={slice.key}
                        fill={slice.fill}
                        stroke="none"
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>

              <div
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
                aria-hidden="true"
              >
                <span className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                  Total
                </span>
                <span className="tabular-nums text-lg font-semibold leading-tight text-[var(--on-surface)]">
                  {formatDuration(effectiveTotal)}
                </span>
              </div>
            </div>

            <ul
              className="flex w-full min-w-0 flex-col gap-2"
              aria-label="Top sites legend"
            >
              {slices.map((slice) => (
                <li
                  key={slice.key}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: slice.fill }}
                      aria-hidden="true"
                    />
                    <span
                      className="truncate font-medium text-[var(--on-surface)]"
                      title={slice.name}
                    >
                      {slice.name}
                    </span>
                  </div>
                  <div className="tabular-nums flex shrink-0 items-center gap-2">
                    <span className="text-[var(--on-surface-variant)]">
                      {formatDuration(slice.seconds)}
                    </span>
                    <span className="min-w-[30px] text-right font-medium text-[var(--on-surface)]">
                      {slice.percent}%
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
