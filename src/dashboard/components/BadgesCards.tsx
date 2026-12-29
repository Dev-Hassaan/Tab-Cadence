import { Lock } from '@material-symbols-svg/react/rounded/icons/lock'
import { WorkspacePremium } from '@material-symbols-svg/react/rounded/icons/workspace-premium'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Rewards } from '../../hooks/useRewards'
import { formatDuration, formatFullDate, getLocalDateKey, parseDateKey } from '../../lib/format'

export function BadgesCards({ rewards }: { rewards: Rewards }) {
  const { badges, unlocked, records, streak } = rewards
  const personalRecords = [
    {
      label: 'Lowest day',
      value: records.lowestDay ? formatDuration(records.lowestDay.seconds) : '—',
      detail: records.lowestDay ? formatFullDate(parseDateKey(records.lowestDay.dateKey)) : '',
    },
    {
      label: 'Best week',
      value: records.bestWeek ? `${formatDuration(records.bestWeek.seconds)} a day` : '—',
      detail: records.bestWeek
        ? `from ${formatFullDate(parseDateKey(records.bestWeek.dateKey))}`
        : 'Needs a finished week',
    },
    {
      label: 'Longest streak',
      value: `${streak.best} ${streak.best === 1 ? 'day' : 'days'}`,
      detail: '',
    },
  ]

  return (
    <>
      <Card className="@container">
        <CardHeader>
          <CardTitle className="text-[var(--on-surface)]">Badges</CardTitle>
          <CardDescription>Rewards go to balance: they never ask for more browsing.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2 @[480px]:grid-cols-2">
            {badges.map((badge) => {
              const date = unlocked[badge.id] ?? badge.earnedOn
              const Icon = date ? WorkspacePremium : Lock
              return (
                <li
                  key={badge.id}
                  className="flex gap-2.5 rounded-[var(--radius-md)] bg-[var(--surface-container-high)] p-2.5 sm:gap-3 sm:p-3"
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-full)] sm:size-10 ${date ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]' : 'bg-[var(--surface-container-highest)] text-[var(--on-surface-variant)]'}`}
                  >
                    <Icon className="size-5 fill-current" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {badge.name}
                      {date === getLocalDateKey() && (
                        <span className="ml-2 rounded-full bg-[var(--primary)] px-2 py-0.5 text-[10px] text-[var(--on-primary)]">
                          New
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[var(--on-surface-variant)]">{badge.description}</p>
                    {date ? (
                      <p className="mt-1 text-xs font-medium text-[var(--primary)]">
                        Unlocked {formatFullDate(parseDateKey(date))}
                      </p>
                    ) : (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-[var(--radius-full)] bg-[var(--surface-container-highest)]">
                          <div
                            className="h-full bg-[var(--primary)]"
                            style={{ width: `${(badge.progress / badge.goal) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs tabular-nums text-[var(--on-surface-variant)]">
                          {badge.progress}/{badge.goal}
                        </span>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[var(--on-surface)]">Personal records</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {personalRecords.map((record) => (
              <div key={record.label} className="rounded-[var(--radius-md)] bg-[var(--surface-container-high)] p-2.5 sm:p-3">
                <dt className="text-xs text-[var(--on-surface-variant)]">{record.label}</dt>
                <dd className="text-base font-semibold tabular-nums">{record.value}</dd>
                <dd className="text-[11px] text-[var(--on-surface-variant)] sm:text-xs">{record.detail}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </>
  )
}
