import { TrendingDown } from '@material-symbols-svg/react/rounded/icons/trending-down'
import { TrendingUp } from '@material-symbols-svg/react/rounded/icons/trending-up'
import { Tip } from '../../components/ui/tooltip'
import { percentChange } from '../../lib/summary'

/** Arrow and percentage against the previous period. */
export function ChangeBadge({ seconds, previous }: { seconds: number; previous: number }) {
  const change = percentChange(seconds, previous)
  if (change === null) return <span className="text-[var(--on-surface-variant)]">new</span>
  if (change === 0) return <span className="text-[var(--on-surface-variant)]">0%</span>
  const Icon = change > 0 ? TrendingUp : TrendingDown
  return (
    <Tip content={`${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)}% on the previous period`}>
    <span
      className="inline-flex items-center gap-0.5 text-[var(--on-surface-variant)]"
    >
      <Icon className="size-3.5 fill-current" aria-hidden="true" />
      <span className="sr-only">{change > 0 ? 'up' : 'down'} </span>
      {Math.abs(change)}%
    </span>
    </Tip>
  )
}
