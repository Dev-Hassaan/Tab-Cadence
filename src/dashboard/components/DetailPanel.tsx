import { Dialog } from '@base-ui/react/dialog'
import { Close } from '@material-symbols-svg/react/rounded/icons/close'
import { useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  formatDuration,
  formatFullDate,
  parseDateKey,
  recentDateKeys,
} from '../../lib/format'
import { siteColor } from '../../lib/siteColor'
import { mainDomain, summarize } from '../../lib/summary'
import type { Period } from '../../lib/period'
import type { DailyRecord, DomainStats } from '../../types/tracking'
import { Tip } from '../../components/ui/tooltip'

export type Detail = { type: 'day'; dateKey: string } | { type: 'site'; domain: string }

export interface DetailPanelProps {
  detail: Detail | null
  dailyRecords: Record<string, DailyRecord>
  period: Period
  group: boolean
  onSelect: (detail: Detail) => void
  onClose: () => void
}

function SiteBars({
  sites,
  total,
  onSelect,
}: {
  sites: DomainStats[]
  total: number
  onSelect: (domain: string) => void
}) {
  return (
    <ul className="flex flex-col gap-1">
      {sites.map((site) => (
        <li key={site.domain}>
          <button
            type="button"
            onClick={() => onSelect(site.domain)}
            className="flex w-full cursor-pointer flex-col gap-1 rounded-[var(--radius-sm)] px-2 py-1.5 text-left hover:bg-[var(--surface-container-high)]"
          >
            <span className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate font-medium">{site.domain}</span>
              <span className="tabular-nums shrink-0 text-[var(--on-surface-variant)]">
                {formatDuration(site.seconds)}
              </span>
            </span>
            <span className="h-1.5 w-full overflow-hidden rounded-[var(--radius-full)] bg-[var(--surface-container-highest)]">
              <span
                className="block h-full rounded-[var(--radius-full)]"
                style={{
                  width: `${total > 0 ? Math.max(2, (site.seconds / total) * 100) : 0}%`,
                  backgroundColor: siteColor(site.domain),
                }}
              />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Stats({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-[var(--radius-md)] bg-[var(--surface-container-high)] p-3">
          <dt className="text-xs text-[var(--on-surface-variant)]">{label}</dt>
          <dd className="tabular-nums text-base font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Trend({
  values,
  color,
  onSelectDay,
}: {
  values: { dateKey: string; seconds: number }[]
  color: string
  onSelectDay: (dateKey: string) => void
}) {
  const max = Math.max(1, ...values.map((value) => value.seconds))
  return (
    <div className="flex h-28 items-end gap-px rounded-[var(--radius-md)] bg-[var(--surface-container-high)] p-2">
      {values.map(({ dateKey, seconds }) => {
        const label = `${formatFullDate(parseDateKey(dateKey))}: ${formatDuration(seconds)}`
        return (
          <Tip key={dateKey} content={label}>
          <button
            type="button"
            aria-label={label}
            onClick={() => onSelectDay(dateKey)}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-end hover:bg-[var(--surface-container-highest)]"
          >
            <span
              className="block w-full rounded-t-[2px]"
              style={{ height: `${(seconds / max) * 100}%`, backgroundColor: color }}
            />
          </button>
          </Tip>
        )
      })}
    </div>
  )
}

export function DetailPanel({
  detail,
  dailyRecords,
  period,
  group,
  onSelect,
  onClose,
}: DetailPanelProps) {
  const popupRef = useRef<HTMLDivElement>(null)
  // Keeps the content in place while the panel slides out.
  const [shown, setShown] = useState(detail)
  if (detail && detail !== shown) setShown(detail)

  const openSite = (domain: string) => onSelect({ type: 'site', domain })

  let title = ''
  let description = ''
  let body: ReactNode = null

  if (shown?.type === 'day') {
    const day = summarize(dailyRecords, [shown.dateKey], group)
    title = formatFullDate(parseDateKey(shown.dateKey))
    description = 'Sites visited on this day'
    body =
      day.totalSeconds === 0 && day.listeningSeconds === 0 ? (
        <p className="text-sm text-[var(--on-surface-variant)]">Nothing was tracked on this day.</p>
      ) : (
        <>
          <Stats
            items={[
              ['Active', formatDuration(day.totalSeconds)],
              ['Visits', day.totalVisits.toLocaleString()],
              ['Listening', formatDuration(day.listeningSeconds)],
            ]}
          />
          <SiteBars sites={day.sites} total={day.totalSeconds} onSelect={openSite} />
        </>
      )
  } else if (shown?.type === 'site') {
    const { domain } = shown
    // A single day makes no trend, so "Today" shows the last week.
    const keys = period.keys.length > 1 ? period.keys : recentDateKeys(7)
    const isGroup = group && mainDomain(domain) === domain
    const find = (dateKeys: string[]) => {
      const { sites } = summarize(dailyRecords, dateKeys, isGroup)
      return sites.find((site) => site.domain === domain)
    }
    const site = find(keys)
    const values = keys.map((dateKey) => ({ dateKey, seconds: find([dateKey])?.seconds ?? 0 }))
    const activeDays = values.filter((value) => value.seconds > 0).length
    title = domain
    description = period.keys.length > 1 ? `Trend for ${period.label}` : 'Trend for the last 7 days'
    body = (
      <>
        <Stats
          items={[
            ['Total', formatDuration(site?.seconds ?? 0)],
            ['Visits', (site?.visits ?? 0).toLocaleString()],
            ['Days used', String(activeDays)],
          ]}
        />
        <Trend
          values={values}
          color={siteColor(domain)}
          onSelectDay={(dateKey) => onSelect({ type: 'day', dateKey })}
        />
        {site && site.children.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Subdomains</h3>
            <SiteBars sites={site.children} total={site.seconds} onSelect={openSite} />
          </div>
        )}
      </>
    )
  }

  return (
    <Dialog.Root open={detail !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          ref={popupRef}
          initialFocus={popupRef}
          className="fixed top-0 right-0 bottom-0 z-50 flex w-full flex-col gap-4 overflow-y-auto bg-[var(--surface-container-low)] p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[var(--on-surface)] shadow-xl transition-transform duration-300 outline-none data-ending-style:translate-x-full data-starting-style:translate-x-full sm:w-[min(400px,calc(100vw-3rem))] sm:rounded-l-[var(--radius-lg)] sm:p-5 short:gap-3 short:p-3.5 motion-reduce:transition-none"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <Dialog.Title className="truncate text-lg font-semibold">{title}</Dialog.Title>
              <Dialog.Description className="text-xs text-[var(--on-surface-variant)]">
                {description}
              </Dialog.Description>
            </div>
            <Dialog.Close
              render={<Button variant="ghost" size="icon-sm" aria-label="Close panel" />}
            >
              <Close className="size-5 fill-current" aria-hidden="true" />
            </Dialog.Close>
          </div>
          {body}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
