import { Dialog } from '@base-ui/react/dialog'
import { Lock } from '@material-symbols-svg/react/rounded/icons/lock'
import { WorkspacePremium } from '@material-symbols-svg/react/rounded/icons/workspace-premium'
import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import type { Rewards } from '../../hooks/useRewards'
import { formatDuration, formatFullDate, parseDateKey } from '../../lib/format'

export function BadgesDialog({ rewards }: { rewards: Rewards }) {
  const { badges, unlocked, records, streak } = rewards
  // Focus the dialog itself, so long content opens at the top.
  const popupRef = useRef<HTMLDivElement>(null)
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
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="outline" className="h-9 rounded-[var(--radius-full)] px-4" />}>
        <WorkspacePremium className="size-4 fill-current" aria-hidden="true" />
        Badges
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          ref={popupRef}
          initialFocus={popupRef}
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[85vh] w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-[var(--radius-lg)] bg-[var(--surface-container-low)] p-5 text-[var(--on-surface)] shadow-xl transition duration-200 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <div className="space-y-1">
            <Dialog.Title className="text-lg font-semibold">Badges and records</Dialog.Title>
            <Dialog.Description className="text-xs text-[var(--on-surface-variant)]">
              Rewards go to balance: they never ask for more browsing.
            </Dialog.Description>
          </div>

          <ul className="grid gap-2 sm:grid-cols-2">
            {badges.map((badge) => {
              const date = unlocked[badge.id] ?? badge.earnedOn
              const Icon = date ? WorkspacePremium : Lock
              return (
                <li
                  key={badge.id}
                  className="flex gap-3 rounded-[var(--radius-md)] bg-[var(--surface-container-high)] p-3"
                >
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-full)] ${date ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]' : 'bg-[var(--surface-container-highest)] text-[var(--on-surface-variant)]'}`}
                  >
                    <Icon className="size-5 fill-current" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{badge.name}</p>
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

          <dl className="grid gap-2 sm:grid-cols-3">
            {personalRecords.map((record) => (
              <div key={record.label} className="rounded-[var(--radius-md)] bg-[var(--surface-container-high)] p-3">
                <dt className="text-xs text-[var(--on-surface-variant)]">{record.label}</dt>
                <dd className="text-base font-semibold tabular-nums">{record.value}</dd>
                <dd className="text-xs text-[var(--on-surface-variant)]">{record.detail}</dd>
              </div>
            ))}
          </dl>

          <Dialog.Close render={<Button className="h-9 self-end rounded-[var(--radius-full)] px-5" />}>
            Close
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
