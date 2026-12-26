import { Public } from '@material-symbols-svg/react/rounded/icons/public'
import { useCallback, useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import type { UseDashboardDataResult } from '../../hooks/useDashboardData'
import { Rise } from '../../components/motion/Rise'
import { useStorageStatus } from '../../hooks/useStorageStatus'
import { recentDateKeys } from '../../lib/format'
import { useRewards } from '../../hooks/useRewards'
import { overLimitSites } from '../../lib/rewards'
import { summarize } from '../../lib/summary'
import { ActivityHeatmap } from './ActivityHeatmap'
import { Celebration } from './Celebration'
import { RewardsStrip } from './RewardsStrip'
import { DailyActivityChart } from './DailyActivityChart'
import { DomainTable } from './DomainTable'
import { KpiCards, type Timeframe } from './KpiCards'
import { Snackbar } from './Snackbar'
import { SaveErrorNotice } from './StorageUsage'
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
  const [notice, setNotice] = useState<{ message: string; undo?: string } | null>(null)
  const closeNotice = useCallback(() => setNotice(null), [])
  const { saveError } = useStorageStatus(null)

  const dayCount = TIMEFRAME_DAYS[timeframe]
  const summary = useMemo(
    () => summarize(data.dailyRecords, recentDateKeys(dayCount)),
    [data.dailyRecords, dayCount],
  )
  const previousTotalSeconds = useMemo(
    () => summarize(data.dailyRecords, recentDateKeys(dayCount, dayCount)).totalSeconds,
    [data.dailyRecords, dayCount],
  )
  const top = summary.domainsList[0]

  const rewards = useRewards(data)
  const { rewardsEnabled, dailyBudgetMinutes } = data.settings
  const todayRecord = data.dailyRecords[rewards.todayKey]
  const goal =
    rewardsEnabled && dailyBudgetMinutes !== null
      ? { seconds: todayRecord?.totalSeconds ?? 0, budgetSeconds: dailyBudgetMinutes * 60 }
      : undefined
  const unlockedNames = rewards.badges
    .filter((badge) => rewards.justUnlocked.includes(badge.id))
    .map((badge) => badge.name)
  const { clearJustUnlocked } = rewards
  const closeUnlockNotice = useCallback(() => clearJustUnlocked([]), [clearJustUnlocked])

  const hasAnyHistory = Object.keys(data.dailyRecords).length > 0
  const hasTimeframeData = summary.totalSeconds > 0 && summary.domainsList.length > 0

  const handleExcludeDomain = (domain: string) => {
    const normalized = domain.trim().toLowerCase()
    if (!normalized) return
    if (data.settings.excludedDomains.includes(normalized)) {
      setNotice({ message: `${normalized} is already excluded from tracking.` })
      return
    }
    void data
      .updateSettings({
        excludedDomains: [...data.settings.excludedDomains, normalized],
      })
      .then((result) => {
        if (result.ok) {
          setNotice({ message: `Excluded ${normalized} from future tracking.`, undo: normalized })
        }
      })
  }

  const handleUndoExclude = (domain: string) => {
    setNotice(null)
    void data.updateSettings({
      excludedDomains: data.settings.excludedDomains.filter((item) => item !== domain),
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

      {saveError && <SaveErrorNotice message={saveError} />}

      {data.isLoading ? (
        <OverviewSkeleton />
      ) : (
        <>
          <KpiCards
            totalSeconds={summary.totalSeconds}
            previousTotalSeconds={previousTotalSeconds}
            topDomain={top ? { domain: top.domain, seconds: top.seconds } : null}
            totalVisits={summary.totalVisits}
            timeframe={timeframe}
            goal={goal}
          />

          {rewardsEnabled && (
            <Rise order={3}>
              <RewardsStrip
                rewards={rewards}
                hasBudget={dailyBudgetMinutes !== null}
                overLimit={overLimitSites(todayRecord, data.settings)}
              />
            </Rise>
          )}

          {(!hasAnyHistory || !hasTimeframeData) && (
            <Card>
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

          <Rise order={3} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lift grid lg:col-span-2">
              <DailyActivityChart
                dailyRecords={data.dailyRecords}
                timeframe={timeframe}
              />
            </div>
            <div className="lift grid">
              <TopSitesDonut
                domains={summary.domains}
                totalSeconds={summary.totalSeconds}
                timeframe={timeframe}
              />
            </div>
          </Rise>

          <Rise order={4} className="lift">
            <ActivityHeatmap dailyRecords={data.dailyRecords} />
          </Rise>

          {hasTimeframeData && (
            <Rise order={5}>
            <DomainTable
              domains={summary.domainsList}
              totalSeconds={summary.totalSeconds}
              onExcludeDomain={handleExcludeDomain}
              activeDomain={data.activeDomain}
            />
            </Rise>
          )}
        </>
      )}

      {rewardsEnabled && unlockedNames.length > 0 && (
        <>
          <Celebration />
          <Snackbar
            message={`Badge unlocked: ${unlockedNames.join(', ')}`}
            onClose={closeUnlockNotice}
          />
        </>
      )}

      {notice && (
        <Snackbar
          message={notice.message}
          actionLabel={notice.undo ? 'Undo' : undefined}
          onAction={() => notice.undo && handleUndoExclude(notice.undo)}
          onClose={closeNotice}
        />
      )}
    </section>
  )
}
