import { useMemo, useState } from 'react'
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
  type ChartConfig,
} from '../../components/ui/chart'
import { SiteIcon } from '../../components/SiteIcon'
import type { DomainStats } from '../../types/tracking'
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation'
import { formatDuration } from '../../lib/format'
import { OTHER_COLOR, siteColor } from '../../lib/siteColor'

export interface TopSitesDonutProps {
  /** Longest first, already grouped. */
  sites: DomainStats[]
  totalSeconds: number
  periodKey: string
  onSelectSite: (domain: string) => void
}

interface SliceItem {
  key: string
  name: string
  seconds: number
  percent: number
  fill: string
}

export function TopSitesDonut({
  sites,
  totalSeconds,
  periodKey,
  onSelectSite,
}: TopSitesDonutProps) {
  // By name, so the highlight survives the live updates that rebuild the slices.
  const [hovered, setHovered] = useState<string | null>(null)
  const animKey = periodKey
  const shouldAnimate = useEntranceAnimation(animKey)

  const { slices, chartConfig, effectiveTotal } = useMemo(() => {
    const sorted = sites.filter((entry) => entry.seconds > 0)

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
      fill: siteColor(entry.domain),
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
  }, [sites, totalSeconds])

  const active = slices.find((slice) => slice.name === hovered)
  // "Other" is a bundle of sites, so it has no icon or page of its own.
  const activeSite = active && active.key !== 'other' ? active.name : null
  const clearHover = () => setHovered(null)

  return (
    <Card className="@container">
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
          <div className="flex flex-col items-center gap-6 @[560px]:flex-row @[560px]:gap-10">
            <div
              className={`relative size-[264px] shrink-0 ${activeSite ? 'cursor-pointer' : ''}`}
              onMouseLeave={clearHover}
              onClick={() => activeSite && onSelectSite(activeSite)}
            >
              <ChartContainer
                config={chartConfig}
                initialDimension={{ width: 264, height: 264 }}
                className="aspect-square size-[264px]"
                aria-label="Donut chart showing share of active time for top domains"
              >
                <PieChart>
                  <Pie
                    key={animKey}
                    data={slices}
                    dataKey="seconds"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    startAngle={90}
                    endAngle={-270}
                    innerRadius={88}
                    outerRadius={128}
                    cornerRadius={6}
                    paddingAngle={slices.length > 1 ? 2 : 0}
                    stroke="none"
                    strokeWidth={0}
                    isAnimationActive={shouldAnimate}
                    animationBegin={0}
                    animationDuration={450}
                    animationEasing="ease-out"
                    onMouseEnter={(_, index) => setHovered(slices[index]?.name ?? null)}
                  >
                    {slices.map((slice) => (
                      <Cell
                        key={slice.key}
                        fill={slice.fill}
                        fillOpacity={active && active.key !== slice.key ? 0.35 : 1}
                        stroke="none"
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>

              <div
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-12 text-center"
                aria-hidden="true"
              >
                {activeSite && <SiteIcon domain={activeSite} size={40} />}
                <span className="mt-1 max-w-full truncate text-xs font-medium text-[var(--on-surface-variant)]">
                  {active ? active.name : 'Total'}
                </span>
                <span className="text-2xl leading-tight font-semibold text-[var(--on-surface)] tabular-nums">
                  {formatDuration(active ? active.seconds : effectiveTotal)}
                </span>
                {active && (
                  <span className="text-xs text-[var(--on-surface-variant)] tabular-nums">
                    {active.percent}% of total
                  </span>
                )}
              </div>
            </div>

            <ul
              className="flex w-full min-w-0 flex-1 flex-col gap-1"
              aria-label="Top sites legend"
              onMouseLeave={clearHover}
            >
              {slices.map((slice) => {
                const isOther = slice.key === 'other'
                return (
                  <li key={slice.key}>
                    <button
                      type="button"
                      disabled={isOther}
                      onClick={() => onSelectSite(slice.name)}
                      onMouseEnter={() => setHovered(slice.name)}
                      onFocus={() => setHovered(slice.name)}
                      onBlur={clearHover}
                      title={isOther ? undefined : `See the trend for ${slice.name}`}
                      className={`flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors ${isOther ? '' : 'cursor-pointer'} ${active?.key === slice.key ? 'bg-[var(--surface-container-high)]' : ''}`}
                    >
                      {isOther ? (
                        <span
                          className="size-7 shrink-0 rounded-full"
                          style={{ backgroundColor: slice.fill }}
                          aria-hidden="true"
                        />
                      ) : (
                        <SiteIcon domain={slice.name} size={28} />
                      )}
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="flex items-center justify-between gap-3 text-sm">
                          <span className="truncate font-medium text-[var(--on-surface)]">
                            {slice.name}
                          </span>
                          <span className="flex shrink-0 items-center gap-3 tabular-nums">
                            <span className="text-xs text-[var(--on-surface-variant)]">
                              {formatDuration(slice.seconds)}
                            </span>
                            <span className="min-w-[34px] text-right font-semibold text-[var(--on-surface)]">
                              {slice.percent}%
                            </span>
                          </span>
                        </span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-container-highest)]">
                          <span
                            className="block h-full rounded-full"
                            style={{ width: `${slice.percent}%`, backgroundColor: slice.fill }}
                          />
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
