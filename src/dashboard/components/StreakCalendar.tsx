import { ChevronLeft } from '@material-symbols-svg/react/rounded/icons/chevron-left'
import { ChevronRight } from '@material-symbols-svg/react/rounded/icons/chevron-right'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { Rewards } from '../../hooks/useRewards'
import { getLocalDateKey, parseDateKey } from '../../lib/format'
import { StreakDay } from './StreakDay'

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

/** A month of streak days, Monday first. */
export function StreakCalendar({ rewards }: { rewards: Rewards }) {
  const { streak, statusOf, todayKey } = rewards
  const [monthsBack, setMonthsBack] = useState(0)

  const today = parseDateKey(todayKey)
  const first = new Date(today.getFullYear(), today.getMonth() - monthsBack, 1, 12)
  const dayCount = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const blanks = (first.getDay() + 6) % 7
  const days = Array.from({ length: dayCount }, (_, index) => {
    const dateKey = getLocalDateKey(new Date(first.getFullYear(), first.getMonth(), index + 1, 12))
    return { dateKey, status: statusOf(dateKey) }
  })
  const met = days.filter((day) => day.status === 'met').length
  const counted = met + days.filter((day) => day.status === 'missed').length
  const title = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(first)

  return (
    <Card className="gap-3 p-3.5 text-[var(--on-surface)] sm:gap-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Previous month"
              onClick={() => setMonthsBack(monthsBack + 1)}
            >
              <ChevronLeft className="size-5 fill-current" aria-hidden="true" />
            </Button>
            <h2 className="text-base font-semibold">{title}</h2>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Next month"
              disabled={monthsBack === 0}
              onClick={() => setMonthsBack(monthsBack - 1)}
            >
              <ChevronRight className="size-5 fill-current" aria-hidden="true" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-y-1.5">
            {WEEKDAYS.map((label) => (
              <span key={label} className="text-center text-xs text-[var(--on-surface-variant)]">
                {label}
              </span>
            ))}
            {Array.from({ length: blanks }, (_, index) => (
              <span key={index} />
            ))}
            {days.map((day, index) => {
              const column = (blanks + index) % 7
              const isMet = day.status === 'met'
              return (
                <StreakDay
                  key={day.dateKey}
                  {...day}
                  number={index + 1}
                  joinsPrevious={isMet && column > 0 && days[index - 1]?.status === 'met'}
                  joinsNext={isMet && column < 6 && days[index + 1]?.status === 'met'}
                />
              )
            })}
          </div>

          <p className="text-sm text-[var(--on-surface-variant)]">
            {counted > 0
              ? `${met} of ${counted} tracked days within budget.`
              : 'No finished days to count in this month.'}{' '}
            Current streak {streak.current}, best {streak.best}.
          </p>
    </Card>
  )
}
