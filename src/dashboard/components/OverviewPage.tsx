import { AnimatePresence } from 'framer-motion'
import { Public } from '@material-symbols-svg/react/rounded/icons/public'
import { useCallback, useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { UseDashboardDataResult } from '../../hooks/useDashboardData'
import { Reveal } from '../../components/motion/Reveal'
import { Rise } from '../../components/motion/Rise'
import { RewardsStrip } from './RewardsStrip'
import type { Rewards } from '../../hooks/useRewards'
import { useStorageStatus } from '../../hooks/useStorageStatus'
import { buildPeriod, type CustomRange, type Timeframe } from '../../lib/period'
import { useSessionLog } from '../../hooks/useSessionLog'
import { secondsByTimeOfDay } from '../../lib/activity'
import { getLocalDateKey } from '../../lib/format'
import { overLimitSites } from '../../lib/rewards'
import { summarize } from '../../lib/summary'
import { ActivityHeatmap } from './ActivityHeatmap'
import { DailyActivityChart } from './DailyActivityChart'
import { DomainTable } from './DomainTable'
import { DetailPanel, type Detail } from './DetailPanel'
import { KpiCards } from './KpiCards'
import { PeriodPicker } from './PeriodPicker'
import { Snackbar } from './Snackbar'
import { SaveErrorNotice } from './StorageUsage'
import { TopSitesDonut } from './TopSitesDonut'

export interface OverviewPageProps {
  data: UseDashboardDataResult
  rewards: Rewards
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Skeleton className="h-[116px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
        <Skeleton className="h-[116px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
        <Skeleton className="h-[116px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
      </div>
      <div className="flex flex-col gap-6">
        <Skeleton className="h-[280px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
        <Skeleton className="h-[280px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
      </div>
      <Skeleton className="h-[260px] rounded-[var(--radius-lg)] bg-[var(--surface-container-low)]" />
    </div>
  )
}

export function OverviewPage({ data, rewards }: OverviewPageProps) {
  const [timeframe, setTimeframe] = useState<Timeframe>('7d')
  const [custom, setCustom] = useState<CustomRange>({ from: '', to: '' })
  const [group, setGroup] = useState(true)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [notice, setNotice] = useState<{ message: string; undo?: string } | null>(null)
  const closeNotice = useCallback(() => setNotice(null), [])
  const { saveError } = useStorageStatus(null)

  const period = buildPeriod(timeframe, custom)
  const { keys, previousKeys } = period
  // `period.key` stands for the dates, which are rebuilt on every render.
  const summary = useMemo(
    () => summarize(data.dailyRecords, keys, group),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.dailyRecords, period.key, group],
  )
  const previous = useMemo(
    () => summarize(data.dailyRecords, previousKeys, group),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.dailyRecords, period.key, group],
  )
  const top = summary.sites[0]
  const selectDay = useCallback((dateKey: string) => setDetail({ type: 'day', dateKey }), [])
  const selectSite = useCallback((domain: string) => setDetail({ type: 'site', domain }), [])

  const { log } = useSessionLog(data.isPreviewMode, data.dailyRecords)
  // Compare today with yesterday up to the same time, when the log allows it.
  const yesterday = timeframe === 'today' ? log[previousKeys[0]] : undefined
  const { rewardsEnabled, dailyBudgetMinutes } = data.settings
  const todayRecord = data.dailyRecords[getLocalDateKey()]
  const overLimit = rewardsEnabled ? overLimitSites(todayRecord, data.settings) : []
  const goal =
    rewardsEnabled && dailyBudgetMinutes !== null
      ? { seconds: todayRecord?.totalSeconds ?? 0, budgetSeconds: dailyBudgetMinutes * 60 }
      : undefined
  const hasAnyHistory = Object.keys(data.dailyRecords).length > 0
  const hasTimeframeData = summary.totalSeconds > 0 && summary.sites.length > 0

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
    <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-4 sm:gap-6 short:gap-3">
      <header className="flex flex-row flex-wrap items-center justify-between gap-2.5 sm:gap-4 short:gap-2.5">
        <div className="min-w-0 space-y-0.5 sm:space-y-1 short:space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--on-surface)] sm:text-2xl short:text-xl">
              Overview
            </h1>
            {data.isPreviewMode && (
              <span className="rounded-[var(--radius-full)] bg-[var(--secondary-container)] px-2 py-0.5 text-[11px] font-medium text-[var(--on-secondary-container)] sm:px-2.5 sm:text-xs short:px-2 short:text-[11px]">
                Preview Data
              </span>
            )}
            {data.settings.isTrackingPaused && (
              <span className="rounded-[var(--radius-full)] bg-[var(--error-container)] px-2 py-0.5 text-[11px] font-medium text-[var(--on-error-container)] sm:px-2.5 sm:text-xs short:px-2 short:text-[11px]">
                Tracking Paused
              </span>
            )}
          </div>
          <p className="hidden text-sm text-[var(--on-surface-variant)] sm:block short:hidden">
            Your browsing activity stays 100% local in Chrome.
          </p>
        </div>

        <PeriodPicker
          timeframe={timeframe}
          custom={custom}
          onTimeframeChange={setTimeframe}
          onCustomChange={setCustom}
        />
      </header>

      <Reveal show={Boolean(saveError)}>
        {saveError && <SaveErrorNotice message={saveError} />}
      </Reveal>

      {data.isLoading ? (
        <OverviewSkeleton />
      ) : (
        <>
          <KpiCards
            totalSeconds={summary.totalSeconds}
            previousTotalSeconds={
              yesterday
                ? secondsByTimeOfDay(yesterday, previousKeys[0], data.now)
                : previous.totalSeconds
            }
            listeningSeconds={summary.listeningSeconds}
            topDomain={top ? { domain: top.domain, seconds: top.seconds } : null}
            totalVisits={summary.totalVisits}
            period={yesterday ? { ...period, compareLabel: 'vs yesterday by now' } : period}
            goal={goal}
          />

          {rewardsEnabled && (
            <Rise order={3}>
              <RewardsStrip rewards={rewards} hasBudget={dailyBudgetMinutes !== null} showLink />
            </Rise>
          )}

          <Reveal show={overLimit.length > 0}>
            <p className="text-sm font-medium text-[var(--error)]">
              Over limit today: {overLimit.join(', ')}
            </p>
          </Reveal>

          <Reveal show={!hasAnyHistory || !hasTimeframeData}>
            <Card>
              <CardContent className="flex flex-col items-center justify-center px-6 py-10 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[var(--radius-full)] bg-[var(--surface-container-high)] text-[var(--on-surface-variant)]">
                  <Public className="size-6 fill-current" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-[var(--on-surface)]">
                  {hasAnyHistory
                    ? `No activity recorded in ${period.label}`
                    : 'No browsing activity tracked yet'}
                </h2>
                <p className="mt-1 max-w-md text-sm text-[var(--on-surface-variant)]">
                  {hasAnyHistory
                    ? 'Switch to a wider timeframe above or browse any website to start filling this period.'
                    : 'Browse any website in Chrome and Tab Cadence will automatically build your local charts and domain breakdown here.'}
                </p>
              </CardContent>
            </Card>
          </Reveal>

          <Rise order={3} className="flex flex-col gap-4 sm:gap-6 short:gap-3">
            <div className="lift grid">
              <DailyActivityChart
                dailyRecords={data.dailyRecords}
                period={period}
                onSelectDay={selectDay}
              />
            </div>
            <div className="lift grid">
              <TopSitesDonut
                sites={summary.sites}
                totalSeconds={summary.totalSeconds}
                periodKey={period.key}
                onSelectSite={selectSite}
              />
            </div>
          </Rise>

          <Rise order={4} className="lift">
            <ActivityHeatmap dailyRecords={data.dailyRecords} onSelectDay={selectDay} />
          </Rise>

          <Reveal show={hasTimeframeData}>
            <Rise order={5}>
            <DomainTable
              periodKey={period.key}
              sites={summary.sites}
              previousSites={previous.sites}
              totalSeconds={summary.totalSeconds}
              group={group}
              onGroupChange={setGroup}
              onSelectSite={selectSite}
              onExcludeDomain={handleExcludeDomain}
              activeDomain={data.activeDomain}
            />
            </Rise>
          </Reveal>
        </>
      )}

      <DetailPanel
        detail={detail}
        dailyRecords={data.dailyRecords}
        period={period}
        group={group}
        onSelect={setDetail}
        onClose={() => setDetail(null)}
      />

      <AnimatePresence>
        {notice && (
          <Snackbar
            message={notice.message}
            actionLabel={notice.undo ? 'Undo' : undefined}
            onAction={() => notice.undo && handleUndoExclude(notice.undo)}
            onClose={closeNotice}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
