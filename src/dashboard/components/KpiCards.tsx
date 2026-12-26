import { Public } from '@material-symbols-svg/react/rounded/icons/public'
import { Remove } from '@material-symbols-svg/react/rounded/icons/remove'
import { Schedule } from '@material-symbols-svg/react/rounded/icons/schedule'
import { Timer } from '@material-symbols-svg/react/rounded/icons/timer'
import { TrendingDown } from '@material-symbols-svg/react/rounded/icons/trending-down'
import { TrendingUp } from '@material-symbols-svg/react/rounded/icons/trending-up'
import { CountUp } from '../../components/motion/CountUp'
import { Rise } from '../../components/motion/Rise'
import { Card, CardContent } from '../../components/ui/card'
import { formatDuration } from '../../lib/format'
import { GoalRing } from './GoalRing'

export type Timeframe = 'today' | '7d' | '30d'

export interface KpiCardsProps {
  totalSeconds: number
  previousTotalSeconds: number
  topDomain: { domain: string; seconds: number } | null
  totalVisits: number
  timeframe: Timeframe
  /** Today against the daily budget, when rewards are on and a budget is set. */
  goal?: { seconds: number; budgetSeconds: number }
}

function getPreviousPeriodLabel(timeframe: Timeframe): string {
  if (timeframe === 'today') return 'vs all of yesterday'
  if (timeframe === '7d') return 'vs prev 7d'
  return 'vs prev 30d'
}

export function KpiCards({
  totalSeconds,
  previousTotalSeconds,
  topDomain,
  totalVisits,
  timeframe,
  goal,
}: KpiCardsProps) {
  const hasPrevious = previousTotalSeconds > 0
  const deltaPct = hasPrevious
    ? Math.round(((totalSeconds - previousTotalSeconds) / previousTotalSeconds) * 100)
    : null
  const periodLabel = getPreviousPeriodLabel(timeframe)

  const topSharePct =
    topDomain && totalSeconds > 0
      ? Math.round((topDomain.seconds / totalSeconds) * 100)
      : 0

  const safeVisits = Math.max(0, Math.floor(totalVisits))
  const avgSecondsPerVisit = safeVisits > 0 ? totalSeconds / safeVisits : 0

  return (
    <div
      className="grid gap-4 md:grid-cols-3"
      role="region"
      aria-label="Key browsing metrics"
    >
      <Rise order={0} className="lift">
      <Card className="h-full bg-[var(--primary-container)] text-[var(--on-primary-container)]">
        <CardContent className="flex h-full flex-col justify-between gap-3 py-1">
          <div className="flex items-center justify-between gap-2 text-xs font-medium opacity-85">
            <span>Total Active Time</span>
            <Schedule className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
          </div>

          <div className="tabular-nums text-3xl leading-none font-semibold tracking-tight">
            <CountUp value={totalSeconds} format={formatDuration} replayKey={timeframe} />
          </div>

          <div className="flex items-center gap-1.5 text-xs font-medium">
            {deltaPct === null ? (
              <span className="rounded-[var(--radius-full)] bg-[var(--on-primary-container)]/10 px-2.5 py-0.5 opacity-90">
                First tracked period
              </span>
            ) : (
              <span className="tabular-nums inline-flex items-center gap-1 rounded-[var(--radius-full)] bg-[var(--on-primary-container)]/10 px-2.5 py-0.5">
                {deltaPct > 0 ? (
                  <TrendingUp className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ) : deltaPct < 0 ? (
                  <TrendingDown className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ) : (
                  <Remove className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                )}
                <span>
                  {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`} {periodLabel}
                </span>
              </span>
            )}
          </div>
        </CardContent>
      </Card>
      </Rise>

      <Card>
        <CardContent className="flex h-full flex-col justify-between gap-3 py-1">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--on-surface-variant)]">
            <span>Top Domain</span>
            <Public className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
          </div>

          <div
            className="truncate text-2xl leading-tight font-semibold tracking-tight text-[var(--on-surface)]"
            title={topDomain?.domain}
          >
            {topDomain ? topDomain.domain : '—'}
          </div>

          <div className="tabular-nums text-xs text-[var(--on-surface-variant)]">
            {topDomain && totalSeconds > 0
              ? `${topSharePct}% of total · ${formatDuration(topDomain.seconds)}`
              : 'No sites tracked yet'}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex h-full flex-col justify-between gap-3 py-1">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--on-surface-variant)]">
            <span>Focus Snapshot</span>
            <Timer className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-3">
          <div className="tabular-nums text-3xl leading-none font-semibold tracking-tight text-[var(--on-surface)]">
            <CountUp
              value={safeVisits}
              format={(value) => Math.round(value).toLocaleString()}
              replayKey={timeframe}
            />{' '}
            <span className="text-base font-medium text-[var(--on-surface-variant)]">
              {safeVisits === 1 ? 'visit' : 'visits'}
            </span>
          </div>

          <div className="tabular-nums text-xs text-[var(--on-surface-variant)]">
            {safeVisits > 0
              ? `Avg ${formatDuration(avgSecondsPerVisit)} per visit`
              : 'No visits recorded yet'}
          </div>
            </div>
            {goal && <GoalRing {...goal} />}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
