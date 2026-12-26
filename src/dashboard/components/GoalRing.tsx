import { motion, useReducedMotion } from 'framer-motion'
import { Tip } from '../../components/ui/tooltip'
import { formatDuration } from '../../lib/format'

const RADIUS = 26
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** Today's time against the daily budget. Turns red when over. */
export function GoalRing({ seconds, budgetSeconds }: { seconds: number; budgetSeconds: number }) {
  const reduceMotion = useReducedMotion()
  const share = seconds / budgetSeconds
  const isOver = share > 1
  const label = isOver
    ? `${formatDuration(seconds - budgetSeconds)} over today's ${formatDuration(budgetSeconds)} budget`
    : `${formatDuration(seconds)} of today's ${formatDuration(budgetSeconds)} budget used`

  return (
    <Tip content={label}>
    <div className="relative size-16 shrink-0" role="img" aria-label={label}>
      <svg viewBox="0 0 64 64" className="size-full -rotate-90">
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="8"
          className="stroke-[var(--surface-container-highest)]"
        />
        <motion.circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          className={isOver ? 'stroke-[var(--error)]' : 'stroke-[var(--primary)]'}
          initial={reduceMotion ? false : { strokeDashoffset: CIRCUMFERENCE }}
          animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - Math.min(1, share)) }}
          transition={{ duration: reduceMotion ? 0 : 0.4, ease: 'easeOut' }}
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center text-xs font-semibold tabular-nums ${isOver ? 'text-[var(--error)]' : 'text-[var(--on-surface)]'}`}
        aria-hidden="true"
      >
        {Math.round(share * 100)}%
      </span>
    </div>
    </Tip>
  )
}
