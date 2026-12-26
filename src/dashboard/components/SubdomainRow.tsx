import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Block } from '@material-symbols-svg/react/rounded/icons/block'
import { Button } from '@/components/ui/button'
import { TableCell, TableRow } from '@/components/ui/table'
import { formatDuration } from '../../lib/format'
import type { DomainStats } from '../../types/tracking'
import { ChangeBadge } from './ChangeBadge'
import { Tip } from '../../components/ui/tooltip'

// eslint-disable-next-line react/only-export-components
export const withAverage = (stats: DomainStats) => ({
  ...stats,
  avgSeconds: stats.visits > 0 ? Math.round(stats.seconds / stats.visits) : 0,
})

export function ExcludeButton({ domain, onExclude }: { domain: string; onExclude: (domain: string) => void }) {
  return (
    <Tip content={`Exclude ${domain} from future tracking`}>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => onExclude(domain)}
        aria-label={`Exclude ${domain} from tracking`}
        className="text-[var(--on-surface-variant)] hover:bg-[var(--error-container)] hover:text-[var(--on-error-container)]"
      >
        <Block className="size-4 fill-current" aria-hidden="true" />
      </Button>
    </Tip>
  )
}

const MotionRow = motion.create(TableRow)

/** A table row cannot animate its height, so each cell slides its own contents. */
function SlidingCell({ className, inner, children }: { className?: string; inner: string; children: ReactNode }) {
  const reduce = useReducedMotion()
  return (
    <TableCell className={`p-0 ${className ?? ''}`}>
      <motion.div
        variants={{ closed: { height: 0, opacity: 0 }, open: { height: 'auto', opacity: 1 } }}
        transition={{ duration: reduce ? 0 : 0.25, ease: 'easeInOut' }}
        className="overflow-hidden"
      >
        <div className={inner}>{children}</div>
      </motion.div>
    </TableCell>
  )
}

export function SubdomainRow({
  stats,
  total,
  previous,
  onSelect,
  onExclude,
}: {
  stats: ReturnType<typeof withAverage>
  total: number
  previous: number | null
  onSelect: (domain: string) => void
  onExclude: (domain: string) => void
}) {
  return (
    <MotionRow
      initial="closed"
      animate="open"
      exit="closed"
      className="border-[var(--outline-variant)]/40 text-xs hover:bg-[var(--surface-container)]"
    >
      <SlidingCell inner="py-2 pr-2 pl-10 md:pl-14">
        <button
          type="button"
          onClick={() => onSelect(stats.domain)}
          className="max-w-[140px] cursor-pointer truncate text-left text-[var(--on-surface-variant)] hover:underline md:max-w-[240px]"
        >
          {stats.domain}
        </button>
      </SlidingCell>
      <SlidingCell className="tabular-nums" inner="px-2 py-2 md:px-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[var(--on-surface)]">{formatDuration(stats.seconds)}</span>
          <span className="flex items-center gap-2 text-[var(--on-surface-variant)]">
            {previous !== null && <ChangeBadge seconds={stats.seconds} previous={previous} />}
            {Math.round((stats.seconds / total) * 100)}%
          </span>
        </div>
      </SlidingCell>
      <SlidingCell className="tabular-nums text-right" inner="px-2 py-2 md:px-4">
        {stats.visits}
      </SlidingCell>
      <SlidingCell
        className="tabular-nums hidden text-right text-[var(--on-surface-variant)] md:table-cell"
        inner="px-4 py-2"
      >
        {formatDuration(stats.avgSeconds)}
      </SlidingCell>
      <SlidingCell className="text-right" inner="px-2 py-2 md:px-4">
        <ExcludeButton domain={stats.domain} onExclude={onExclude} />
      </SlidingCell>
    </MotionRow>
  )
}
