import { motion } from 'framer-motion'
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

const FadingRow = motion.create(TableRow)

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
    <FadingRow
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="border-[var(--outline-variant)]/40 text-xs hover:bg-[var(--surface-container)]">
      <TableCell className="py-2 pr-2 pl-10 md:pl-14">
        <button
          type="button"
          onClick={() => onSelect(stats.domain)}
          className="max-w-[140px] cursor-pointer truncate text-left text-[var(--on-surface-variant)] hover:underline md:max-w-[240px]"
        >
          {stats.domain}
        </button>
      </TableCell>
      <TableCell className="tabular-nums px-2 py-2 md:px-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[var(--on-surface)]">{formatDuration(stats.seconds)}</span>
          <span className="flex items-center gap-2 text-[var(--on-surface-variant)]">
            {previous !== null && <ChangeBadge seconds={stats.seconds} previous={previous} />}
            {Math.round((stats.seconds / total) * 100)}%
          </span>
        </div>
      </TableCell>
      <TableCell className="tabular-nums px-2 py-2 text-right md:px-4">{stats.visits}</TableCell>
      <TableCell className="tabular-nums hidden px-4 py-2 text-right text-[var(--on-surface-variant)] md:table-cell">
        {formatDuration(stats.avgSeconds)}
      </TableCell>
      <TableCell className="px-2 py-2 text-right md:px-4">
        <ExcludeButton domain={stats.domain} onExclude={onExclude} />
      </TableCell>
    </FadingRow>
  )
}
