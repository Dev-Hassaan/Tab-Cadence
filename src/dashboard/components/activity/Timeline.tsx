import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDuration, parseDateKey } from '../../../lib/format'
import { siteColor } from '../../../lib/siteColor'
import { mainDomain } from '../../../lib/summary'
import type { SessionEntry } from '../../../types/tracking'

const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

/** Midnight to midnight, one block per session. Sound from other tabs runs underneath. */
export function Timeline({ dateKey, entries }: { dateKey: string; entries: SessionEntry[] }) {
  const midnight = parseDateKey(dateKey).setHours(0, 0, 0, 0)
  const percent = (ms: number) => Math.min(100, Math.max(0, (ms / 86_400_000) * 100))
  const lanes = (['active', 'listening'] as const)
    .map((type) => ({ type, items: entries.filter((entry) => entry.type === type) }))
    .filter((lane) => lane.type === 'active' || lane.items.length > 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[var(--on-surface)]">Timeline</CardTitle>
        <CardDescription>Point at a block to see the site and times.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {lanes.map(({ type, items }) => (
          <div
            key={type}
            role="img"
            aria-label={`${type === 'active' ? 'Active' : 'Listening'} sessions through the day. The log below lists each one.`}
            className={`relative overflow-hidden rounded-[var(--radius-sm)] bg-[var(--surface-container-highest)] ${type === 'active' ? 'h-10' : 'h-3'}`}
          >
            {items.map((entry) => (
              <span
                key={`${entry.start}-${entry.domain}`}
                title={`${entry.domain}\n${clock.format(entry.start)} to ${clock.format(entry.end)} · ${formatDuration((entry.end - entry.start) / 1000)}`}
                className="absolute top-0 bottom-0 min-w-px"
                style={{
                  left: `${percent(entry.start - midnight)}%`,
                  width: `${percent(entry.end - entry.start)}%`,
                  backgroundColor: siteColor(mainDomain(entry.domain)),
                }}
              />
            ))}
          </div>
        ))}
        <div className="flex justify-between text-xs text-[var(--on-surface-variant)] tabular-nums">
          {['00:00', '06:00', '12:00', '18:00', '24:00'].map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
