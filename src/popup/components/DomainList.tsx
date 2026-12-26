import { Public } from '@material-symbols-svg/react/rounded/icons/public'
import { SwapVert } from '@material-symbols-svg/react/rounded/icons/swap-vert'
import { motion, useReducedMotion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Cell, Pie, PieChart } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { Rise } from '../../components/motion/Rise'
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation'
import { formatDuration } from '../../lib/format'
import { OTHER_COLOR, siteColor } from '../../lib/siteColor'
import type { DomainStats } from '../../types/tracking'
import { Tip } from '../../components/ui/tooltip'

interface DomainListProps {
  domains: Record<string, DomainStats>
  totalSeconds: number
  activeDomain: string | null
}

type SortMode = 'time' | 'name' | 'visits'

const SORT_LABELS: Record<SortMode, string> = {
  time: 'Time',
  name: 'Name',
  visits: 'Visits',
}

const NEXT_SORT: Record<SortMode, SortMode> = {
  time: 'visits',
  visits: 'name',
  name: 'time',
}

export function DomainList({
  domains,
  totalSeconds,
  activeDomain,
}: DomainListProps) {
  const [sortMode, setSortMode] = useState<SortMode>('time')
  const reduceMotion = useReducedMotion()
  const animateChart = useEntranceAnimation('popup')

  const domainEntries = useMemo(() => {
    const list = Object.values(domains)
    return list.sort((a, b) => {
      if (sortMode === 'name') return a.domain.localeCompare(b.domain)
      if (sortMode === 'visits') return b.visits - a.visits || b.seconds - a.seconds
      return b.seconds - a.seconds
    })
  }, [domains, sortMode])

  const rankedByTime = useMemo(() => {
    return Object.values(domains).sort((a, b) => b.seconds - a.seconds)
  }, [domains])

  const { chartData, chartConfig } = useMemo(() => {
    const topFive = rankedByTime.slice(0, 5)
    const restSeconds = rankedByTime
      .slice(5)
      .reduce((sum, item) => sum + item.seconds, 0)

    const slices = topFive.map((item, index) => ({
      key: `slice-${index}`,
      label: item.domain,
      seconds: Math.max(0, item.seconds),
      fill: siteColor(item.domain),
    }))

    if (restSeconds > 0) {
      slices.push({
        key: 'slice-other',
        label: 'Other',
        seconds: restSeconds,
        fill: OTHER_COLOR,
      })
    }

    const config: ChartConfig = {}
    for (const slice of slices) {
      config[slice.key] = {
        label: slice.label,
        color: slice.fill,
      }
    }

    return { chartData: slices, chartConfig: config }
  }, [rankedByTime])

  if (domainEntries.length === 0) {
    return (
      <section className="rounded-[var(--radius-lg)] bg-[var(--surface-container-low)] px-4 py-10 text-center">
        <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-[var(--radius-full)] bg-[var(--surface-container-high)] text-[var(--on-surface-variant)]">
          <Public className="h-5 w-5 fill-current" aria-hidden="true" />
        </div>
        <h2 className="text-sm font-medium text-[var(--on-surface)]">
          No sites tracked yet
        </h2>
        <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
          Visit any website and your time breakdown will appear here automatically.
        </p>
      </section>
    )
  }

  const denominator = Math.max(1, totalSeconds)

  return (
    <Rise order={1}>
    <section
      className="rounded-[var(--radius-lg)] bg-[var(--surface-container-low)] p-4"
      aria-label="Sites breakdown"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--on-surface)]">
          Sites Breakdown
        </h2>
        <button
          type="button"
          onClick={() => setSortMode((prev) => NEXT_SORT[prev])}
          className="flex cursor-pointer items-center gap-1 rounded-[var(--radius-full)] bg-[var(--surface-container)] px-2.5 py-1 text-[11px] font-medium text-[var(--on-surface-variant)] transition-colors hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          aria-label={`Sorted by ${SORT_LABELS[sortMode]}. Click to change sort order.`}
        >
          <SwapVert className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>{SORT_LABELS[sortMode]}</span>
        </button>
      </div>

      <div className="relative mx-auto mb-4 h-[148px] w-full max-w-[180px]">
        <ChartContainer
          config={chartConfig}
          initialDimension={{ width: 180, height: 148 }}
          className="aspect-auto h-[148px] w-full"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(value, _name, item) => {
                    const seconds = Number(value) || 0
                    const label =
                      (item.payload as { label?: string } | undefined)?.label ?? ''
                    return (
                      <div className="flex w-full items-center justify-between gap-3">
                        <span className="truncate text-[var(--on-surface-variant)]">
                          {label}
                        </span>
                        <span className="tabular-nums font-medium text-[var(--on-surface)]">
                          {formatDuration(seconds)}
                        </span>
                      </div>
                    )
                  }}
                />
              }
            />
            <Pie
              data={chartData}
              dataKey="seconds"
              nameKey="key"
              innerRadius={46}
              outerRadius={66}
              paddingAngle={2}
              strokeWidth={0}
              isAnimationActive={animateChart}
              animationDuration={400}
            >
              {chartData.map((entry) => (
                <Cell key={entry.key} fill={entry.fill} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular-nums text-lg font-semibold leading-tight text-[var(--on-surface)]">
            {domainEntries.length}
          </span>
          <span className="text-[10px] font-medium text-[var(--on-surface-variant)]">
            {domainEntries.length === 1 ? 'site' : 'sites'}
          </span>
        </div>
      </div>

      <ul className="space-y-2.5">
        {domainEntries.map((item) => {
          const share = Math.min(100, Math.round((item.seconds / denominator) * 100))
          const color = siteColor(item.domain)
          const isActive = item.domain === activeDomain

          return (
            <li key={item.domain} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-[var(--radius-full)]"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-[var(--on-surface)]">
                    {item.domain}
                  </span>
                  {isActive && (
                    <Tip content="Currently active">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-[var(--radius-full)] bg-[var(--tertiary)]"
                        aria-label="Currently active"
                      />
                    </Tip>
                  )}
                </div>

                <div className="tabular-nums flex shrink-0 items-center gap-2">
                  <span className="text-[var(--on-surface-variant)]">
                    {share}%
                  </span>
                  <span className="min-w-[46px] text-right font-medium text-[var(--on-surface)]">
                    {formatDuration(item.seconds)}
                  </span>
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-[var(--radius-full)] bg-[var(--surface-container-high)]">
                <motion.div
                  className="h-full rounded-[var(--radius-full)]"
                  style={{ backgroundColor: color }}
                  initial={reduceMotion ? false : { width: 0 }}
                  animate={{ width: `${Math.max(item.seconds > 0 ? 2 : 0, share)}%` }}
                  transition={{ duration: reduceMotion ? 0 : 0.35, ease: 'easeOut' }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
    </Rise>
  )
}
