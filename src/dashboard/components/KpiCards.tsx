import { Public } from '@material-symbols-svg/react/rounded/icons/public'
import { Remove } from '@material-symbols-svg/react/rounded/icons/remove'
import { Schedule } from '@material-symbols-svg/react/rounded/icons/schedule'
import { Timer } from '@material-symbols-svg/react/rounded/icons/timer'
import { TrendingDown } from '@material-symbols-svg/react/rounded/icons/trending-down'
import { TrendingUp } from '@material-symbols-svg/react/rounded/icons/trending-up'
import { Card, CardContent } from '../../components/ui/card'

export type Timeframe = 'today' | '7d' | '30d'

export interface KpiCardsProps {
  totalSeconds: number
  previousTotalSeconds: number
  topDomain: { domain: string; seconds: number } | null
  totalVisits: number
  timeframe: Timeframe
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
  if (minutes > 0) return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`
  return `${seconds}s`
}

function getPreviousPeriodLabel(timeframe: Timeframe): string {
  if (timeframe === 'today') return 'vs yesterday'
  if (timeframe === '7d') return 'vs prev 7d'
  return 'vs prev 30d'
}

export function KpiCards({
  totalSeconds,
  previousTotalSeconds,
  topDomain,
  totalVisits,
  timeframe,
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
      <Card className="bg-[var(--primary-container)] text-[var(--on-primary-container)] ring-0">
        <CardContent className="flex h-full flex-col justify-between gap-3 py-1">
          <div className="flex items-center justify-between gap-2 text-xs font-medium opacity-85">
            <span>Total Active Time</span>
            <Schedule className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
          </div>

          <div className="tabular-nums text-3xl leading-none font-semibold tracking-tight">
            {formatClock(totalSeconds)}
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

      <Card className="bg-[var(--surface-container-low)] ring-1 ring-[var(--outline-variant)]/40">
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

      <Card className="bg-[var(--surface-container-low)] ring-1 ring-[var(--outline-variant)]/40">
        <CardContent className="flex h-full flex-col justify-between gap-3 py-1">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--on-surface-variant)]">
            <span>Focus Snapshot</span>
            <Timer className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
          </div>

          <div className="tabular-nums text-3xl leading-none font-semibold tracking-tight text-[var(--on-surface)]">
            {safeVisits.toLocaleString()}{' '}
            <span className="text-base font-medium text-[var(--on-surface-variant)]">
              {safeVisits === 1 ? 'visit' : 'visits'}
            </span>
          </div>

          <div className="tabular-nums text-xs text-[var(--on-surface-variant)]">
            {safeVisits > 0
              ? `Avg ${formatDuration(avgSecondsPerVisit)} per visit`
              : 'No visits recorded yet'}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
