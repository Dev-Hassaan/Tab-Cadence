import { LocalFireDepartment } from '@material-symbols-svg/react/rounded/icons/local-fire-department'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import type { Rewards } from '../../hooks/useRewards'
import { BadgesDialog } from './BadgesDialog'

interface RewardsStripProps {
  rewards: Rewards
  hasBudget: boolean
  overLimit: string[]
}

export function RewardsStrip({ rewards, hasBudget, overLimit }: RewardsStripProps) {
  const { streak, badges, unlocked } = rewards
  const next = badges
    .filter((badge) => !unlocked[badge.id] && !badge.earnedOn)
    .sort((a, b) => b.progress / b.goal - a.progress / a.goal)[0]

  return (
    <Card className="flex-row flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        {hasBudget ? (
          <>
            <span className="flex items-center gap-2 font-semibold text-[var(--on-surface)]">
              <LocalFireDepartment
                className={`size-5 fill-current ${streak.current > 0 ? 'text-[var(--chart-8)]' : 'text-[var(--outline)]'}`}
                aria-hidden="true"
              />
              {streak.current}-day streak
            </span>
            <span className="text-[var(--on-surface-variant)]">Best {streak.best}</span>
          </>
        ) : (
          <Link to="/settings" className="font-medium text-[var(--primary)] hover:underline">
            Set a daily budget to start a streak
          </Link>
        )}
        {next && (
          <span className="text-[var(--on-surface-variant)]">
            Next: {next.name} ({next.progress}/{next.goal})
          </span>
        )}
        {overLimit.length > 0 && (
          <span className="rounded-[var(--radius-full)] bg-[var(--error-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--on-error-container)]">
            Over limit today: {overLimit.join(', ')}
          </span>
        )}
      </div>
      <BadgesDialog rewards={rewards} />
    </Card>
  )
}
