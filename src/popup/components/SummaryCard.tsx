import { PauseCircle } from '@material-symbols-svg/react/rounded/icons/pause-circle'
import { RadioButtonChecked } from '@material-symbols-svg/react/rounded/icons/radio-button-checked'
import { Schedule } from '@material-symbols-svg/react/rounded/icons/schedule'
import { motion } from 'framer-motion'

interface SummaryCardProps {
  dateKey: string
  totalSeconds: number
  activeDomain: string | null
  currentSessionSeconds: number
  domainCount: number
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

function formatReadableDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  if (!year || !month || !day) return dateKey
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(year, month - 1, day))
}

export function SummaryCard({
  dateKey,
  totalSeconds,
  activeDomain,
  currentSessionSeconds,
  domainCount,
}: SummaryCardProps) {
  const isTracking = Boolean(activeDomain)

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="rounded-[var(--radius-xl)] bg-[var(--primary-container)] p-4 text-[var(--on-primary-container)]"
      aria-label="Today's browsing summary"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium opacity-85">
          <Schedule className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>Today · {formatReadableDate(dateKey)}</span>
        </div>

        <div
          className={`flex max-w-[180px] items-center gap-1.5 rounded-[var(--radius-full)] px-2.5 py-1 text-[11px] font-medium ${
            isTracking
              ? 'bg-[var(--tertiary-container)] text-[var(--on-tertiary-container)]'
              : 'bg-[var(--surface-container-lowest)]/80 text-[var(--on-surface-variant)]'
          }`}
        >
          {isTracking ? (
            <RadioButtonChecked
              className="h-3.5 w-3.5 shrink-0 fill-current"
              aria-hidden="true"
            />
          ) : (
            <PauseCircle
              className="h-3.5 w-3.5 shrink-0 fill-current"
              aria-hidden="true"
            />
          )}
          <span className="truncate">{activeDomain ?? 'Paused'}</span>
        </div>
      </div>

      <div className="tabular-nums mt-3 text-[36px] leading-none font-semibold tracking-tight">
        {formatClock(totalSeconds)}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--on-primary-container)]/12 pt-2.5 text-xs opacity-90">
        <span>
          {domainCount} {domainCount === 1 ? 'site' : 'sites'} tracked
        </span>
        <span className="tabular-nums font-medium">
          {isTracking ? `Session ${formatClock(currentSessionSeconds)}` : 'Idle / unfocused'}
        </span>
      </div>
    </motion.section>
  )
}
