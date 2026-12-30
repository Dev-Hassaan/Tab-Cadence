import { Reveal } from '../../components/motion/Reveal'
import { Add } from '@material-symbols-svg/react/rounded/icons/add'
import { Close } from '@material-symbols-svg/react/rounded/icons/close'
import { Trophy } from '@material-symbols-svg/react/rounded/icons/trophy'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import type { UseDashboardDataResult } from '../../hooks/useDashboardData'
import { formatDuration } from '../../lib/format'

const BUDGET_CHOICES = [30, 60, 120, 180, 240, 300, 360, 480, 600]
const LIMIT_CHOICES = [10, 15, 30, 45, 60, 120, 180]
const TRIGGER_CLASS =
  'h-9 min-w-[128px] rounded-[var(--radius-full)] bg-[var(--surface-container-highest)] px-3.5 text-sm'

const minutesLabel = (minutes: number) => formatDuration(minutes * 60)

export function GoalsCard({ data }: { data: UseDashboardDataResult }) {
  const { settings } = data
  const { dailyBudgetMinutes: budget, siteLimits } = settings
  const [site, setSite] = useState('')
  const [minutes, setMinutes] = useState(30)
  const [error, setError] = useState<string | null>(null)

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault()
    const domain = site.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]
    if (!/^[^\s.]+(\.[^\s.]+)+$/.test(domain)) {
      setError('Enter a site like youtube.com.')
      return
    }
    setError(null)
    const result = await data.updateSettings({ siteLimits: { ...siteLimits, [domain]: minutes } })
    if (result.ok) setSite('')
  }

  const removeLimit = (domain: string) => {
    const next = { ...siteLimits }
    delete next[domain]
    void data.updateSettings({ siteLimits: next })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base text-[var(--on-surface)]">
          <Trophy className="size-4 fill-current text-[var(--primary)]" aria-hidden="true" />
          Goals &amp; Rewards
        </CardTitle>
        <CardDescription className="text-xs text-[var(--on-surface-variant)]">
          Set a budget to earn streaks and badges for staying within it.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y divide-[var(--outline-variant)]/40">
        <div className="flex items-center justify-between gap-4 pb-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[var(--on-surface)]">Rewards</p>
            <p className="text-xs text-[var(--on-surface-variant)]">
              Show the goal ring and the Rewards page with streaks and badges.
            </p>
          </div>
          <Switch
            checked={settings.rewardsEnabled}
            onCheckedChange={(checked) => void data.updateSettings({ rewardsEnabled: Boolean(checked) })}
            aria-label="Rewards"
          />
        </div>

        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[var(--on-surface)]">Daily Budget</p>
            <p className="text-xs text-[var(--on-surface-variant)]">Total active time you aim to stay under.</p>
          </div>
          <Select
            value={budget === null ? 'off' : String(budget)}
            onValueChange={(value) =>
              void data.updateSettings({ dailyBudgetMinutes: value === 'off' ? null : Number(value) })
            }
          >
            <SelectTrigger aria-label="Daily budget" className={`${TRIGGER_CLASS} w-full sm:w-auto`}>
              <SelectValue>{budget === null ? 'No budget' : minutesLabel(budget)}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="off">No budget</SelectItem>
              {BUDGET_CHOICES.map((choice) => (
                <SelectItem key={choice} value={String(choice)}>
                  {minutesLabel(choice)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-3 pt-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[var(--on-surface)]">Site Limits</p>
            <p className="text-xs text-[var(--on-surface-variant)]">
              Optional. A day over any limit does not count toward your streak.
            </p>
          </div>
          <form onSubmit={(event) => void handleAdd(event)} className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Input
              value={site}
              onChange={(event) => {
                setSite(event.target.value)
                setError(null)
              }}
              placeholder="youtube.com"
              aria-label="Site to limit"
              className="h-9 w-full rounded-[var(--radius-full)] bg-[var(--surface-container-highest)] px-3.5 text-sm sm:min-w-[160px] sm:flex-1"
            />
            <div className="flex gap-2">
              <Select value={String(minutes)} onValueChange={(value) => setMinutes(Number(value))}>
                <SelectTrigger aria-label="Daily limit for the site" className={`${TRIGGER_CLASS} flex-1 sm:flex-none`}>
                  <SelectValue>{minutesLabel(minutes)}</SelectValue>
                </SelectTrigger>
                <SelectContent align="end">
                  {LIMIT_CHOICES.map((choice) => (
                    <SelectItem key={choice} value={String(choice)}>
                      {minutesLabel(choice)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" className="h-9 shrink-0 rounded-[var(--radius-full)] px-4">
                <Add className="size-4 fill-current" aria-hidden="true" />
                Add
              </Button>
            </div>
          </form>
          <Reveal show={Boolean(error)}>
          {error && (
            <p role="alert" className="text-xs font-medium text-[var(--error)]">
              {error}
            </p>
          )}
          </Reveal>
          {Object.keys(siteLimits).length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Site limits">
              {Object.entries(siteLimits).map(([domain, limit]) => (
                <li
                  key={domain}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] bg-[var(--secondary-container)] py-1 pr-1.5 pl-3 text-xs font-medium text-[var(--on-secondary-container)]"
                >
                  {domain} · {minutesLabel(limit)}
                  <button
                    type="button"
                    onClick={() => removeLimit(domain)}
                    aria-label={`Remove limit for ${domain}`}
                    className="flex size-5 cursor-pointer items-center justify-center rounded-[var(--radius-full)] hover:bg-[var(--on-secondary-container)]/15 focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
                  >
                    <Close className="size-3.5 fill-current" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
