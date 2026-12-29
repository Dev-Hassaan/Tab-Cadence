import { LocalFireDepartment } from '@material-symbols-svg/react/rounded/icons/local-fire-department'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import type { Rewards } from '../../hooks/useRewards'
import { getLocalDateKey, parseDateKey } from '../../lib/format'
import { StreakDay } from './StreakDay'

interface RewardsStripProps {
  rewards: Rewards
  hasBudget: boolean
  /** Adds a way to the Rewards page. */
  showLink?: boolean
}

function currentWeek(todayKey: string): string[] {
  const monday = parseDateKey(todayKey)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday)
    day.setDate(monday.getDate() + index)
    return getLocalDateKey(day)
  })
}

export function RewardsStrip({ rewards, hasBudget, showLink }: RewardsStripProps) {
  const { streak, badges, unlocked, statusOf, todayKey } = rewards
  const next = badges
    .filter((badge) => !unlocked[badge.id] && !badge.earnedOn)
    .sort((a, b) => b.progress / b.goal - a.progress / a.goal)[0]
  const week = currentWeek(todayKey).map((dateKey) => ({ dateKey, status: statusOf(dateKey) }))
  const lit = hasBudget && streak.current > 0
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' })

  return (
    <Card className="flex-row flex-wrap items-center justify-between gap-x-4 gap-y-3 px-3 py-3 sm:gap-x-6 sm:gap-y-4 sm:px-5 sm:py-4 short:gap-x-2.5 short:gap-y-2 short:px-3 short:py-2.5 sm:short:flex-nowrap">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-4 short:gap-2.5">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-full sm:size-16 short:size-10 ${lit ? 'bg-[var(--chart-8)]/15 text-[var(--chart-8)]' : 'bg-[var(--surface-container-highest)] text-[var(--outline)]'}`}
        >
          <LocalFireDepartment className="size-6 fill-current sm:size-10 short:size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          {hasBudget ? (
            <p className="flex items-baseline gap-1.5 text-[var(--on-surface)] sm:gap-2 short:gap-1.5">
              <span className="text-2xl leading-none font-bold tabular-nums sm:text-4xl short:text-2xl">{streak.current}</span>
              <span className="text-sm font-semibold sm:text-base short:text-sm">day streak</span>
            </p>
          ) : (
            <Link to="/settings" className="text-sm font-medium text-[var(--primary)] hover:underline sm:text-base short:text-sm">
              Set a daily budget to start a streak
            </Link>
          )}
          <p className="mt-0.5 truncate text-[11px] text-[var(--on-surface-variant)] sm:mt-1 sm:text-xs short:mt-0.5 short:text-[11px]">
            {hasBudget && `Best ${streak.best}`}
            {hasBudget && next && ' · '}
            {next && `Next: ${next.name} (${next.progress}/${next.goal})`}
          </p>
        </div>
      </div>

      {hasBudget && (
        <ol aria-label="This week" className="grid w-full max-w-[320px] shrink-0 grid-cols-7 short:max-w-[218px]">
          {week.map((day, index) => {
            const isMet = day.status === 'met'
            return (
              <li key={day.dateKey} className="flex flex-col items-center gap-1 sm:gap-1.5 short:gap-0.5">
                <span
                  className={`text-[11px] font-medium sm:text-xs short:text-[11px] ${day.dateKey === todayKey ? 'text-[var(--on-surface)]' : 'text-[var(--on-surface-variant)]'}`}
                >
                  {weekday.format(parseDateKey(day.dateKey)).slice(0, 2)}
                </span>
                <StreakDay
                  {...day}
                  joinsPrevious={isMet && week[index - 1]?.status === 'met'}
                  joinsNext={isMet && week[index + 1]?.status === 'met'}
                />
              </li>
            )
          })}
        </ol>
      )}
      {showLink && (
        <Link
          to="/rewards"
          className="shrink-0 rounded-full bg-[var(--secondary-container)] px-3 py-1.5 text-xs font-medium text-[var(--on-secondary-container)] transition-[filter] hover:brightness-95 sm:px-4 sm:py-2 sm:text-sm short:px-3 short:py-1.5 short:text-xs"
        >
          All rewards
        </Link>
      )}
    </Card>
  )
}
