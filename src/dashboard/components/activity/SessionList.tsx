import { Delete } from '@material-symbols-svg/react/rounded/icons/delete'
import { Download } from '@material-symbols-svg/react/rounded/icons/download'
import { Search } from '@material-symbols-svg/react/rounded/icons/search'
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatDuration } from '../../../lib/format'
import { siteColor } from '../../../lib/siteColor'
import { mainDomain } from '../../../lib/summary'
import type { SessionEntry } from '../../../types/tracking'

const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

const REASONS: Record<SessionEntry['reason'], string> = {
  switched: 'Switched away',
  idle: 'Went idle',
  locked: 'Screen locked',
  unfocused: 'Left Chrome',
  paused: 'Tracking paused',
  left: 'Left the page',
  stopped: 'Sound stopped',
  midnight: 'Past midnight',
  closed: 'Closed',
}

interface SessionListProps {
  entries: SessionEntry[]
  /** Sessions still running; they cannot be deleted yet. */
  open: Set<SessionEntry>
  onDelete: (entry: SessionEntry) => void
  onExport: () => void
}

export function SessionList({ entries, open, onDelete, onExport }: SessionListProps) {
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState<SessionEntry | null>(null)
  const needle = query.trim().toLowerCase()
  const shown = entries
    .filter((entry) => entry.domain.includes(needle))
    .sort((a, b) => b.start - a.start)

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <CardTitle className="text-[var(--on-surface)]">Session log</CardTitle>
          <CardDescription>
            {shown.length} {shown.length === 1 ? 'session' : 'sessions'} on this day
          </CardDescription>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <div className="relative w-full sm:w-52">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 fill-current text-[var(--on-surface-variant)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search this day..."
              aria-label="Search sessions"
              className="h-9 rounded-[var(--radius-full)] bg-[var(--surface-container-highest)] pl-8 text-sm"
            />
          </div>
          <Button variant="outline" className="h-9 w-full rounded-[var(--radius-full)] px-4 sm:w-auto" onClick={onExport}>
            <Download className="size-4 fill-current" aria-hidden="true" />
            Export all as CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {shown.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--on-surface-variant)]">
            {needle ? `No sessions match "${query.trim()}".` : 'No sessions were logged on this day.'}
          </p>
        ) : (
          <ul className="max-h-[420px] divide-y divide-[var(--outline-variant)]/40 overflow-y-auto short:max-h-[220px]">
            <AnimatePresence initial={false}>
            {shown.map((entry) => (
              <motion.li
                key={`${entry.type}-${entry.start}-${entry.domain}`}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
              <div className="flex items-center gap-2.5 py-2 sm:gap-3 sm:py-2.5">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: siteColor(mainDomain(entry.domain)) }}
                  aria-hidden="true"
                />
                <span className="hidden w-32 shrink-0 text-xs text-[var(--on-surface-variant)] tabular-nums sm:inline">
                  {clock.format(entry.start)} – {clock.format(entry.end)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-[var(--on-surface)]">{entry.domain}</span>
                  <span className="block text-xs text-[var(--on-surface-variant)]">
                    <span className="tabular-nums sm:hidden">
                      {clock.format(entry.start)} – {clock.format(entry.end)} ·{' '}
                    </span>
                    {entry.type === 'listening' ? 'Listening · ' : ''}
                    {open.has(entry) ? 'Still running' : REASONS[entry.reason]}
                  </span>
                </span>
                <span className="shrink-0 text-sm text-[var(--on-surface)] tabular-nums">
                  {formatDuration((entry.end - entry.start) / 1000)}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={open.has(entry)}
                  onClick={() => setPending(entry)}
                  aria-label={`Delete ${entry.domain} at ${clock.format(entry.start)}`}
                  className="text-[var(--on-surface-variant)] hover:bg-[var(--error-container)] hover:text-[var(--on-error-container)]"
                >
                  <Delete className="size-4 fill-current" aria-hidden="true" />
                </Button>
              </div>
              </motion.li>
            ))}
            </AnimatePresence>
          </ul>
        )}
      </CardContent>

      <AlertDialog open={pending !== null} onOpenChange={(isOpen) => !isOpen && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this session?</AlertDialogTitle>
            <AlertDialogDescription>
              {pending &&
                `${formatDuration((pending.end - pending.start) / 1000)} on ${pending.domain} is taken off this day. This cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pending) onDelete(pending)
                setPending(null)
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
