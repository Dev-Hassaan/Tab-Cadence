import { LocalFireDepartment } from '@material-symbols-svg/react/rounded/icons/local-fire-department'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import type { Rewards } from '../../hooks/useRewards'
import { getLocalDateKey, parseDateKey } from '../../lib/format'
import { BadgesDialog } from './BadgesDialog'
import { StreakCalendar } from './StreakCalendar'
import { StreakDay } from './StreakDay'

interface RewardsStripProps {
  rewards: Rewards
  hasBudget: boolean
  overLimit: string[]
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

export function RewardsStrip({ rewards, hasBudget, overLimit }: RewardsStripProps) {
  const { streak, badges, unlocked, statusOf, todayKey } = rewards
  const next = badges
    .filter((badge) => !unlocked[badge.id] && !badge.earnedOn)
    .sort((a, b) => b.progress / b.goal - a.progress / a.goal)[0]
  const week = currentWeek(todayKey).map((dateKey) => ({ dateKey, status: statusOf(dateKey) }))
  const lit = hasBudget && streak.current > 0
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' })

  return (
    <Card className="flex-row flex-wrap items-center justify-between gap-x-6 gap-y-4 px-5 py-4">
      <div className="flex min-w-0 items-center gap-4">
        <span
          className={`flex size-16 shrink-0 items-center justify-center rounded-full ${lit ? 'bg-[var(--chart-8)]/15 text-[var(--chart-8)]' : 'bg-[var(--surface-container-highest)] text-[var(--outline)]'}`}
        >
          <LocalFireDepartment className="size-10 fill-current" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          {hasBudget ? (
            <p className="flex items-baseline gap-2 text-[var(--on-surface)]">
              <span className="text-4xl leading-none font-bold tabular-nums">{streak.current}</span>
              <span className="text-base font-semibold">day streak</span>
            </p>
          ) : (
            <Link to="/settings" className="font-medium text-[var(--primary)] hover:underline">
              Set a daily budget to start a streak
            </Link>
          )}
          <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
            {hasBudget && `Best ${streak.best}`}
            {hasBudget && next && ' · '}
            {next && `Next badge: ${next.name} (${next.progress}/${next.goal})`}
          </p>
          {overLimit.length > 0 && (
            <p className="mt-1 text-xs font-medium text-[var(--error)]">
              Over limit today: {overLimit.join(', ')}
            </p>
          )}
        </div>
      </div>

      {hasBudget && (
        <ol aria-label="This week" className="grid w-full max-w-[320px] grid-cols-7">
          {week.map((day, index) => {
            const isMet = day.status === 'met'
            return (
              <li key={day.dateKey} className="flex flex-col items-center gap-1.5">
                <span
                  className={`text-xs font-medium ${day.dateKey === todayKey ? 'text-[var(--on-surface)]' : 'text-[var(--on-surface-variant)]'}`}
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

      <div className="flex gap-2">
        {hasBudget && <StreakCalendar rewards={rewards} />}
        <BadgesDialog rewards={rewards} />
      </div>
    </Card>
  )
}
