import { Check } from '@material-symbols-svg/react/rounded/icons/check'
import { Close } from '@material-symbols-svg/react/rounded/icons/close'
import { LocalFireDepartment } from '@material-symbols-svg/react/rounded/icons/local-fire-department'
import { Tip } from '../../components/ui/tooltip'
import { formatFullDate, parseDateKey } from '../../lib/format'
import type { DayStatus } from '../../lib/rewards'

const STATUS: Record<DayStatus, { label: string; circle: string }> = {
  met: {
    label: 'within budget',
    circle: 'bg-[var(--chart-8)] text-[var(--surface)]',
  },
  missed: {
    label: 'over budget',
    circle: 'bg-[var(--error-container)] text-[var(--on-error-container)]',
  },
  'on-track': {
    label: 'on track, counts when the day ends',
    circle: 'border-2 border-dashed border-[var(--chart-8)] text-[var(--chart-8)]',
  },
  over: {
    label: 'over budget',
    circle: 'border-2 border-dashed border-[var(--error)] text-[var(--error)]',
  },
  empty: {
    label: 'nothing to count',
    circle: 'bg-[var(--surface-container-highest)] text-[var(--on-surface-variant)]',
  },
}

interface StreakDayProps {
  dateKey: string
  status: DayStatus
  /** Shown in a circle that has no icon. */
  number?: number
  joinsPrevious: boolean
  joinsNext: boolean
}

/** One day circle. Neighbouring days within budget are joined by a band. */
export function StreakDay({ dateKey, status, number, joinsPrevious, joinsNext }: StreakDayProps) {
  const label = `${formatFullDate(parseDateKey(dateKey))}: ${STATUS[status].label}`
  const band = 'absolute top-0 bottom-0 w-1/2 bg-[var(--chart-8)]/25'
  const Icon =
    status === 'met'
      ? Check
      : status === 'missed' || status === 'over'
        ? Close
        : status === 'on-track'
          ? LocalFireDepartment
          : null

  return (
    <Tip content={label}>
    <div className="relative flex w-full justify-center">
      {joinsPrevious && <span className={`${band} left-0`} />}
      {joinsNext && <span className={`${band} right-0`} />}
      <span
        role="img"
        aria-label={label}
        className={`relative flex size-8 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${STATUS[status].circle}`}
      >
        {Icon ? <Icon className="size-4 fill-current" aria-hidden="true" /> : number}
      </span>
    </div>
    </Tip>
  )
}
