import { motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { SiteIcon } from '../../../components/SiteIcon'
import { formatDuration } from '../../../lib/format'
import { OTHER_COLOR, siteColor } from '../../../lib/siteColor'
import { mainDomain } from '../../../lib/summary'
import type { SessionEntry } from '../../../types/tracking'

const HOUR = 3_600_000
const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
const hourClock = new Intl.DateTimeFormat(undefined, { hour: 'numeric' })

const seconds = (entries: SessionEntry[]) =>
  entries.reduce((sum, entry) => sum + (entry.end - entry.start) / 1000, 0)

/** One row for each of the five longest sites, the rest together, then background sound. */
function toLanes(entries: SessionEntry[]) {
  const bySite = new Map<string, SessionEntry[]>()
  for (const entry of entries.filter((item) => item.type === 'active')) {
    const site = mainDomain(entry.domain)
    bySite.set(site, [...(bySite.get(site) ?? []), entry])
  }
  const sorted = [...bySite].sort((a, b) => seconds(b[1]) - seconds(a[1]))
  const lanes = sorted
    .slice(0, 5)
    .map(([name, items]) => ({ name, site: name as string | null, items }))
  const rest = sorted.slice(5).flatMap(([, items]) => items)
  if (rest.length) lanes.push({ name: 'Other', site: null, items: rest })
  const listening = entries.filter((entry) => entry.type === 'listening')
  if (listening.length) lanes.push({ name: 'Listening', site: null, items: listening })
  return lanes
}

/** One row per site, zoomed to the hours that have something in them. */
export function Timeline({ entries }: { entries: SessionEntry[] }) {
  const reduceMotion = useReducedMotion()
  const [hovered, setHovered] = useState<{ lane: string; entry: SessionEntry } | null>(null)

  const lanes = toLanes(entries)
  const first = new Date(Math.min(...entries.map((entry) => entry.start))).setMinutes(0, 0, 0)
  const lastEnd = Math.max(...entries.map((entry) => entry.end))
  const hours = entries.length ? Math.max(2, Math.ceil((lastEnd - first) / HOUR)) : 0
  const percent = (ms: number) => (ms / (hours * HOUR)) * 100
  const step = Math.max(1, Math.ceil(hours / 6))
  const ticks = Array.from({ length: Math.floor(hours / step) + 1 }, (_, i) => i * step)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[var(--on-surface)]">Timeline</CardTitle>
        <CardDescription>
          Your top sites through the day. Point at a block to see the times.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {!entries.length && (
          <p className="py-6 text-center text-sm text-[var(--on-surface-variant)]">
            Nothing was recorded on this day.
          </p>
        )}
        {lanes.map((lane, row) => (
          <div key={lane.name} className="flex h-8 items-center gap-3">
            <span className="flex w-24 shrink-0 items-center gap-2 text-xs text-[var(--on-surface)] sm:w-40">
              {lane.site ? (
                <SiteIcon domain={lane.site} size={20} />
              ) : (
                <span className="size-5 shrink-0 rounded-full bg-[var(--chart-6)]" aria-hidden="true" />
              )}
              <span className="truncate">{lane.name}</span>
            </span>
            <div
              role="img"
              aria-label={`${lane.name}: ${formatDuration(seconds(lane.items))}. The session log lists each visit.`}
              className="relative h-4 flex-1 rounded-full bg-[var(--surface-container-highest)]"
              onMouseLeave={() => setHovered(null)}
            >
              {lane.items.map((entry) => {
                const color =
                  lane.name === 'Other' ? OTHER_COLOR : siteColor(mainDomain(entry.domain))
                return (
                  <motion.span
                    key={`${entry.start}-${entry.domain}`}
                    className="absolute inset-y-0 min-w-1 rounded-full hover:z-10 hover:brightness-110"
                    style={{
                      left: `${percent(entry.start - first)}%`,
                      width: `${percent(entry.end - entry.start)}%`,
                      backgroundColor: color,
                      originX: 0,
                    }}
                    initial={reduceMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1, scaleY: 1 }}
                    whileHover={{ scaleY: 1.4 }}
                    transition={{ duration: 0.35, delay: row * 0.04, ease: 'easeOut' }}
                    onMouseEnter={() => setHovered({ lane: lane.name, entry })}
                  />
                )
              })}
              {hovered?.lane === lane.name && (
                <Tip
                  entry={hovered.entry}
                  at={percent((hovered.entry.start + hovered.entry.end) / 2 - first)}
                />
              )}
            </div>
          </div>
        ))}
        {hours > 0 && (
          <div className="relative mr-0 ml-27 h-4 text-xs text-[var(--on-surface-variant)] tabular-nums sm:ml-43">
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute whitespace-nowrap"
                style={{
                  left: `${(tick / hours) * 100}%`,
                  transform: `translateX(-${(tick / hours) * 100}%)`,
                }}
              >
                {hourClock.format(first + tick * HOUR)}
              </span>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/** Shifted by its own position, so it stays inside the track at both ends. */
function Tip({ entry, at }: { entry: SessionEntry; at: number }) {
  return (
    <span
      className="pointer-events-none absolute bottom-full z-20 mb-2 flex flex-col rounded-[var(--radius-sm)] bg-[var(--on-surface)] px-3 py-1.5 text-xs whitespace-nowrap text-[var(--surface)] tabular-nums"
      style={{ left: `${at}%`, transform: `translateX(-${at}%)` }}
    >
      <span className="font-semibold">{entry.domain}</span>
      <span>
        {clock.format(entry.start)} to {clock.format(entry.end)} ·{' '}
        {formatDuration((entry.end - entry.start) / 1000)}
      </span>
    </span>
  )
}
