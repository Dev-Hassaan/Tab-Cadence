import type { Rewards } from '../../hooks/useRewards'
import type { UseDashboardDataResult } from '../../hooks/useDashboardData'
import { Rise } from '../../components/motion/Rise'
import { overLimitSites } from '../../lib/rewards'
import { BadgesCards } from './BadgesCards'
import { RewardsStrip } from './RewardsStrip'
import { StreakCalendar } from './StreakCalendar'

export function RewardsPage({ data, rewards }: { data: UseDashboardDataResult; rewards: Rewards }) {
  const hasBudget = data.settings.dailyBudgetMinutes !== null
  const overLimit = overLimitSites(data.dailyRecords[rewards.todayKey], data.settings)

  return (
    <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-4 sm:gap-6 short:gap-3">
      <header className="space-y-0.5 sm:space-y-1 short:space-y-0.5">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--on-surface)] sm:text-2xl short:text-xl">Rewards</h1>
        <p className="text-xs text-[var(--on-surface-variant)] sm:text-sm short:text-xs">
          Your streak, badges and best days.
        </p>
      </header>

      {overLimit.length > 0 && (
        <p className="text-sm font-medium text-[var(--error)]">
          Over limit today: {overLimit.join(', ')}
        </p>
      )}

      <Rise order={0}>
        <RewardsStrip rewards={rewards} hasBudget={hasBudget} />
      </Rise>

      <Rise order={1} className="grid grid-cols-1 items-start gap-4 sm:gap-6 md:grid-cols-[280px_minmax(0,1fr)] lg:grid-cols-[360px_minmax(0,1fr)] short:gap-3">
        {hasBudget && <StreakCalendar rewards={rewards} />}
        <div className={`flex min-w-0 flex-col gap-4 sm:gap-6 short:gap-3 ${hasBudget ? '' : 'md:col-span-2'}`}>
          <BadgesCards rewards={rewards} />
        </div>
      </Rise>
    </section>
  )
}
