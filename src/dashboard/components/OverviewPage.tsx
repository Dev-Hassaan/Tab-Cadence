import { Public } from '@material-symbols-svg/react/rounded/icons/public'
import { Search } from '@material-symbols-svg/react/rounded/icons/search'
import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import type { UseDashboardDataResult } from '../../hooks/useDashboardData'
import type { DailyRecord, DomainStats } from '../../types/tracking'
import { ActivityHeatmap } from './ActivityHeatmap'
import { DailyActivityChart } from './DailyActivityChart'
import { DomainTable } from './DomainTable'
import { KpiCards, type Timeframe } from './KpiCards'
import { TopSitesDonut } from './TopSitesDonut'

export interface OverviewPageProps {
  data: UseDashboardDataResult
}

const TIMEFRAME_DAYS: Record<Timeframe, number> = {
  today: 1,
  '7d': 7,
  '30d': 30,
}

const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  today: 'Today',
  '7d': '7 Days',
  '30d': '30 Days',
}

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getDateKeysRange(days: number, offsetDays = 0): string[] {
  const keys: string[] = []
  const now = new Date()
  for (let i = 0; i < days; i += 1) {
    const cursor = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offsetDays - i,
    )
    keys.push(getLocalDateKey(cursor))
  }
  return keys
}

function aggregateTimeframe(
  dailyRecords: Record<string, DailyRecord>,
  timeframe: Timeframe,
) {
  const dayCount = TIMEFRAME_DAYS[timeframe]
  const currentKeys = getDateKeysRange(dayCount, 0)
  const previousKeys = getDateKeysRange(dayCount, dayCount)

  let totalSeconds = 0
  let totalVisits = 0
  const domainsMap: Record<string, DomainStats> = {}

  for (const key of currentKeys) {
    const record = dailyRecords[key]
    if (!record) continue
    totalSeconds += Math.max(0, record.totalSeconds)

    for (const [domainKey, stats] of Object.entries(record.domains)) {
      const existing = domainsMap[domainKey]
      if (existing) {
        existing.seconds += Math.max(0, stats.seconds)
        existing.visits += Math.max(0, stats.visits)
        existing.lastVisited = Math.max(existing.lastVisited, stats.lastVisited)
      } else {
        domainsMap[domainKey] = {
          domain: stats.domain || domainKey,
          seconds: Math.max(0, stats.seconds),
          visits: Math.max(0, stats.visits),
          lastVisited: stats.lastVisited,
        }
      }
      totalVisits += Math.max(0, stats.visits)
    }
  }

  let previousTotalSeconds = 0
  for (const key of previousKeys) {
    const record = dailyRecords[key]
    if (record) {
      previousTotalSeconds += Math.max(0, record.totalSeconds)
    }
  }

  const domainsList = Object.values(domainsMap).sort(
    (a, b) => b.seconds - a.seconds,
  )
  const top = domainsList[0] ?? null
  const topDomain = top ? { domain: top.domain, seconds: top.seconds } : null

  return {
    totalSeconds,
    previousTotalSeconds,
    domainsMap,
    domainsList,
    topDomain,
    totalVisits,
  }
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Skeleton className="h-[116px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
        <Skeleton className="h-[116px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
        <Skeleton className="h-[116px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Skeleton className="h-[280px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)] lg:col-span-2" />
        <Skeleton className="h-[280px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
      </div>
      <Skeleton className="h-[188px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
      <Skeleton className="h-[260px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
    </div>
  )
}

export function OverviewPage({ data }: OverviewPageProps) {
  const [timeframe, setTimeframe] = useState<Timeframe>('7d')
  const [searchQuery, setSearchQuery] = useState('')
  const [excludeNotice, setExcludeNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!excludeNotice) return
    const timer = window.setTimeout(() => setExcludeNotice(null), 3500)
    return () => window.clearTimeout(timer)
  }, [excludeNotice])

  const summary = useMemo(
    () => aggregateTimeframe(data.dailyRecords, timeframe),
    [data.dailyRecords, timeframe],
  )

  const hasAnyHistory = Object.keys(data.dailyRecords).length > 0
  const hasTimeframeData = summary.totalSeconds > 0 && summary.domainsList.length > 0

  const handleExcludeDomain = (domain: string) => {
    const normalized = domain.trim().toLowerCase()
    if (!normalized) return
    if (data.settings.excludedDomains.includes(normalized)) {
      setExcludeNotice(`${normalized} is already excluded from tracking.`)
      return
    }
    void data
      .updateSettings({
        excludedDomains: [...data.settings.excludedDomains, normalized],
      })
      .then((result) => {
        if (result.ok) {
          setExcludeNotice(`Excluded ${normalized} from future tracking.`)
        }
      })
  }

  return (
    <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--on-surface)]">
              Overview
            </h1>
            {data.isPreviewMode && (
              <span className="rounded-[var(--radius-full)] bg-[var(--secondary-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--on-secondary-container)]">
                Preview Data
              </span>
            )}
            {data.settings.isTrackingPaused && (
              <span className="rounded-[var(--radius-full)] bg-[var(--error-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--on-error-container)]">
                Tracking Paused
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--on-surface-variant)]">
            Your browsing activity stays 100% local in Chrome.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 fill-current text-[var(--on-surface-variant)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search domains..."
              aria-label="Search tracked domains"
              className="h-9 rounded-[var(--radius-full)] bg-[var(--surface-container-low)] pl-8 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]"
            />
          </div>

          <Select
            value={timeframe}
            onValueChange={(value) => {
              if (value === 'today' || value === '7d' || value === '30d') {
                setTimeframe(value)
              }
            }}
          >
            <SelectTrigger
              aria-label="Select timeframe"
              className="h-9 min-w-[116px] rounded-[var(--radius-full)] bg-[var(--surface-container-low)] px-3.5 text-sm font-medium text-[var(--on-surface)]"
            >
              <SelectValue>{TIMEFRAME_LABELS[timeframe]}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="7d">7 Days</SelectItem>
              <SelectItem value="30d">30 Days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      {excludeNotice && (
        <div
          role="status"
          className="rounded-[var(--radius-md)] bg-[var(--secondary-container)] px-4 py-2 text-xs font-medium text-[var(--on-secondary-container)]"
        >
          {excludeNotice}
        </div>
      )}

      {data.isLoading ? (
        <OverviewSkeleton />
      ) : (
        <>
          <KpiCards
            totalSeconds={summary.totalSeconds}
            previousTotalSeconds={summary.previousTotalSeconds}
            topDomain={summary.topDomain}
            totalVisits={summary.totalVisits}
            timeframe={timeframe}
          />

          {(!hasAnyHistory || !hasTimeframeData) && (
            <Card className="bg-[var(--surface-container-low)] ring-0">
              <CardContent className="flex flex-col items-center justify-center px-6 py-10 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[var(--radius-full)] bg-[var(--surface-container-high)] text-[var(--on-surface-variant)]">
                  <Public className="size-6 fill-current" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-[var(--on-surface)]">
                  {hasAnyHistory
                    ? `No activity recorded in ${TIMEFRAME_LABELS[timeframe]}`
                    : 'No browsing activity tracked yet'}
                </h2>
                <p className="mt-1 max-w-md text-sm text-[var(--on-surface-variant)]">
                  {hasAnyHistory
                    ? 'Switch to a wider timeframe above or browse any website to start filling this period.'
                    : 'Browse any website in Chrome and Tab Cadence will automatically build your local charts and domain breakdown here.'}
                </p>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <DailyActivityChart
                dailyRecords={data.dailyRecords}
                timeframe={timeframe}
              />
            </div>
            <TopSitesDonut
              domains={summary.domainsMap}
              totalSeconds={summary.totalSeconds}
              timeframe={timeframe}
            />
          </div>

          <ActivityHeatmap dailyRecords={data.dailyRecords} />

          {hasTimeframeData && (
            <DomainTable
              domains={summary.domainsList}
              totalSeconds={summary.totalSeconds}
              searchQuery={searchQuery}
              onExcludeDomain={handleExcludeDomain}
              activeDomain={data.activeDomain}
            />
          )}
        </>
      )}
    </section>
  )
}
