import { LocalFireDepartment } from '@material-symbols-svg/react/rounded/icons/local-fire-department'
import { PauseCircle } from '@material-symbols-svg/react/rounded/icons/pause-circle'
import { AnimatePresence, motion } from 'framer-motion'
import { Badge } from '../../components/ui/badge'
import { CountUp } from '../../components/motion/CountUp'
import { Reveal } from '../../components/motion/Reveal'
import { Rise } from '../../components/motion/Rise'
import { SiteIcon } from '../../components/SiteIcon'
import { formatClock, formatDayDate, formatDuration, parseDateKey } from '../../lib/format'
import type { PopupStreak } from './usePopupStreak'

interface SummaryCardProps {
  dateKey: string
  totalSeconds: number
  activeDomain: string | null
  currentSessionSeconds: number
  streak: PopupStreak | null
}

export function SummaryCard(props: SummaryCardProps) {
  const { dateKey, totalSeconds, activeDomain, currentSessionSeconds, streak } = props
  const share = streak ? totalSeconds / streak.budgetSeconds : 0

  return (
    <Rise>
      <section
        className="rounded-[var(--radius-lg)] bg-[var(--primary-container)] p-4 text-[var(--on-primary-container)]"
        aria-label="Today's browsing summary"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium opacity-85">
            Today · {formatDayDate(parseDateKey(dateKey))}
          </span>
          {streak && (
            <span className="flex items-center gap-1 rounded-full bg-[var(--surface-container-lowest)]/80 px-2.5 py-1 text-xs font-semibold text-[var(--on-surface)]">
              <LocalFireDepartment
                className={`size-4 fill-current ${streak.days > 0 ? 'text-[var(--chart-8)]' : 'text-[var(--outline)]'}`}
                aria-hidden="true"
              />
              {streak.days} day streak
            </span>
          )}
        </div>

        <div className="mt-2 text-center text-[44px] leading-tight font-semibold tracking-tight tabular-nums">
          <CountUp value={totalSeconds} format={formatClock} />
        </div>

        <Reveal show={streak !== null}>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--on-primary-container)]/15">
            <motion.div
              className={`h-full rounded-full ${share > 1 ? 'bg-[var(--error)]' : 'bg-[var(--primary)]'}`}
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, share * 100)}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
          {streak && (
            <p className="mt-1.5 text-center text-xs opacity-85">
              {share > 1
                ? `${formatDuration(totalSeconds - streak.budgetSeconds)} over your budget`
                : `${formatDuration(streak.budgetSeconds - totalSeconds)} left of your budget`}
            </p>
          )}
        </Reveal>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeDomain ?? 'paused'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mt-3 flex items-center gap-2.5 rounded-[var(--radius-md)] bg-[var(--surface-container-lowest)]/80 px-3 py-2 text-xs text-[var(--on-surface)]"
          >
            {activeDomain ? (
              <SiteIcon domain={activeDomain} size={24} />
            ) : (
              <PauseCircle className="size-6 fill-current" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1 truncate font-medium">{activeDomain ?? 'Paused'}</span>
            {activeDomain && (
              <Badge className="h-6 gap-1.5 tabular-nums">
                <span className="size-1.5 rounded-full bg-current motion-safe:animate-pulse" />
                {formatClock(currentSessionSeconds)}
              </Badge>
            )}
          </motion.div>
        </AnimatePresence>
      </section>
    </Rise>
  )
}
