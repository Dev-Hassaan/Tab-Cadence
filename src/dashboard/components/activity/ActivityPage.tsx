import { ChevronLeft } from '@material-symbols-svg/react/rounded/icons/chevron-left'
import { AnimatePresence } from 'framer-motion'
import { ChevronRight } from '@material-symbols-svg/react/rounded/icons/chevron-right'
import { History } from '@material-symbols-svg/react/rounded/icons/history'
import { useCallback, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Rise } from '../../../components/motion/Rise'
import type { UseDashboardDataResult } from '../../../hooks/useDashboardData'
import { useSessionLog } from '../../../hooks/useSessionLog'
import {
  dayStats,
  secondsByTimeOfDay,
  toCsv,
} from '../../../lib/activity'
import { formatFullDate, getLocalDateKey, parseDateKey } from '../../../lib/format'
import type { SessionEntry } from '../../../types/tracking'
import { Snackbar } from '../Snackbar'
import { DayStatsCards } from './DayStatsCards'
import { HourCharts } from './HourCharts'
import { SessionList } from './SessionList'
import { Timeline } from './Timeline'

function shiftDay(dateKey: string, days: number): string {
  const date = parseDateKey(dateKey)
  date.setDate(date.getDate() + days)
  return getLocalDateKey(date)
}

function downloadCsv(text: string, dateKey: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `tab-cadence-sessions-${dateKey}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export function ActivityPage({ data }: { data: UseDashboardDataResult }) {
  const { log, open, isLoading, deleteEntry } = useSessionLog(data.isPreviewMode, data.dailyRecords)
  const todayKey = getLocalDateKey()
  const [chosen, setChosen] = useState('')
  const dateKey = chosen || todayKey
  const isToday = dateKey === todayKey
  const [notice, setNotice] = useState<string | null>(null)
  const closeNotice = useCallback(() => setNotice(null), [])

  const entries = useMemo(() => log[dateKey] ?? [], [log, dateKey])
  const before = log[shiftDay(dateKey, -1)]
  const previousSeconds = before
    ? secondsByTimeOfDay(
        before,
        shiftDay(dateKey, -1),
        // A finished day is compared whole.
        isToday ? data.now : parseDateKey(todayKey).setHours(23, 59, 59),
      )
    : null
  const hasLog = Object.values(log).some((list) => list.length > 0)

  const handleDelete = (entry: SessionEntry) => {
    void deleteEntry(dateKey, entry).then((ok) =>
      setNotice(ok ? 'Session deleted.' : 'That session could not be deleted.'),
    )
  }

  return (
    <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-4 sm:gap-6 short:gap-3">
      <header className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-center md:justify-between short:flex-row short:items-center short:justify-between short:gap-2.5">
        <div className="space-y-0.5 sm:space-y-1 short:space-y-0.5">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--on-surface)] sm:text-2xl short:text-xl">Activity</h1>
          <p className="text-xs text-[var(--on-surface-variant)] sm:text-sm short:text-xs">
            {formatFullDate(parseDateKey(dateKey))}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Previous day"
            onClick={() => setChosen(shiftDay(dateKey, -1))}
          >
            <ChevronLeft className="size-5 fill-current" aria-hidden="true" />
          </Button>
          <Input
            type="date"
            aria-label="Date"
            value={dateKey}
            max={todayKey}
            onChange={(event) => setChosen(event.target.value)}
            className="h-9 w-36 rounded-[var(--radius-full)] bg-[var(--surface-container-low)] px-3.5 text-sm scheme-light sm:w-40 dark:scheme-dark"
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Next day"
            disabled={isToday}
            onClick={() => setChosen(shiftDay(dateKey, 1))}
          >
            <ChevronRight className="size-5 fill-current" aria-hidden="true" />
          </Button>
        </div>
      </header>

      {!isLoading && !hasLog ? (
        <Card>
          <CardContent className="flex flex-col items-center px-6 py-10 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-[var(--surface-container-high)] text-[var(--on-surface-variant)]">
              <History className="size-6 fill-current" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-[var(--on-surface)]">No sessions logged yet</h2>
            <p className="mt-1 max-w-md text-sm text-[var(--on-surface-variant)]">
              Browse for a minute or two. Each visit then appears here with its start and end time.
              Time tracked before the log was added shows only on the Overview.
            </p>
          </CardContent>
        </Card>
      ) : (
        !isLoading && (
          <>
            <Rise order={0}>
              <DayStatsCards stats={dayStats(entries)} previousSeconds={previousSeconds} isToday={isToday} />
            </Rise>
            <Rise order={1}>
              <Timeline key={dateKey} entries={entries} />
            </Rise>
            <Rise order={2}>
              <HourCharts dateKey={dateKey} entries={entries} log={log} />
            </Rise>
            <Rise order={3}>
              <SessionList
                entries={entries}
                open={open}
                onDelete={handleDelete}
                onExport={() => downloadCsv(toCsv(log), todayKey)}
              />
            </Rise>
          </>
        )
      )}

      <AnimatePresence>
        {notice && <Snackbar message={notice} onClose={closeNotice} />}
      </AnimatePresence>
    </section>
  )
}
