import { Public } from '@material-symbols-svg/react/rounded/icons/public'
import { SwapVert } from '@material-symbols-svg/react/rounded/icons/swap-vert'
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { Reveal } from '../../components/motion/Reveal'
import { Rise } from '../../components/motion/Rise'
import { SiteDonut } from '../../components/SiteDonut'
import { SiteIcon } from '../../components/SiteIcon'
import { formatDuration } from '../../lib/format'
import { siteColor } from '../../lib/siteColor'
import { toSlices } from '../../lib/slices'
import type { DomainStats } from '../../types/tracking'

interface DomainListProps {
  domains: Record<string, DomainStats>
  totalSeconds: number
  activeDomain: string | null
}

type SortMode = 'time' | 'name' | 'visits'

const SORT_LABELS: Record<SortMode, string> = { time: 'Time', name: 'Name', visits: 'Visits' }
const NEXT_SORT: Record<SortMode, SortMode> = { time: 'visits', visits: 'name', name: 'time' }
const SHOWN = 5

const SORTERS: Record<SortMode, (a: DomainStats, b: DomainStats) => number> = {
  time: (a, b) => b.seconds - a.seconds,
  visits: (a, b) => b.visits - a.visits || b.seconds - a.seconds,
  name: (a, b) => a.domain.localeCompare(b.domain),
}

export function DomainList({ domains, totalSeconds, activeDomain }: DomainListProps) {
  const [sortMode, setSortMode] = useState<SortMode>('time')
  const [showAll, setShowAll] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const list = Object.values(domains)

  if (list.length === 0) {
    return (
      <section className="rounded-[var(--radius-lg)] bg-[var(--surface-container-low)] px-4 py-10 text-center">
        <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-[var(--radius-full)] bg-[var(--surface-container-high)] text-[var(--on-surface-variant)]">
          <Public className="h-5 w-5 fill-current" aria-hidden="true" />
        </div>
        <h2 className="text-sm font-medium text-[var(--on-surface)]">No sites tracked yet</h2>
        <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
          Visit any website and your time breakdown will appear here automatically.
        </p>
      </section>
    )
  }

  const slices = toSlices([...list].sort(SORTERS.time), totalSeconds)
  const sorted = [...list].sort(SORTERS[sortMode])
  // A site outside the top five is part of the "Other" slice.
  const highlighted = hovered && !slices.some((slice) => slice.name === hovered) ? 'Other' : hovered

  const row = (item: DomainStats) => {
    const share = Math.min(100, Math.round((item.seconds / Math.max(1, totalSeconds)) * 100))
    return (
      <motion.li
        key={item.domain}
        layout="position"
        transition={{ duration: 0.25, ease: 'easeOut' }}
        onMouseEnter={() => setHovered(item.domain)}
        onMouseLeave={() => setHovered(null)}
        className={`flex items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-1.5 transition-colors ${hovered === item.domain ? 'bg-[var(--surface-container-high)]' : ''}`}
      >
        <SiteIcon domain={item.domain} size={24} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-medium text-[var(--on-surface)]">
              {item.domain}
              {item.domain === activeDomain && (
                <span
                  className="ml-1.5 inline-block size-1.5 rounded-full bg-[var(--tertiary)] align-middle"
                  aria-label="Currently active"
                />
              )}
            </span>
            <span className="flex shrink-0 gap-2 tabular-nums">
              <span className="text-[var(--on-surface-variant)]">{share}%</span>
              <span className="min-w-[46px] text-right font-medium">
                {formatDuration(item.seconds)}
              </span>
            </span>
          </span>
          <span className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-container-highest)]">
            <motion.span
              className="block h-full rounded-full"
              style={{ backgroundColor: siteColor(item.domain) }}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(2, share)}%` }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            />
          </span>
        </span>
      </motion.li>
    )
  }

  return (
    <Rise order={1}>
      <section
        className="rounded-[var(--radius-lg)] bg-[var(--surface-container-low)] p-3"
        aria-label="Sites breakdown"
      >
        <div className="mb-2 flex items-center justify-between gap-2 px-1">
          <h2 className="text-sm font-semibold text-[var(--on-surface)]">
            {list.length} {list.length === 1 ? 'site' : 'sites'} today
          </h2>
          <button
            type="button"
            onClick={() => setSortMode((prev) => NEXT_SORT[prev])}
            className="flex cursor-pointer items-center gap-1 rounded-[var(--radius-full)] bg-[var(--surface-container)] px-2.5 py-1 text-[11px] font-medium text-[var(--on-surface-variant)] transition-colors hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            aria-label={`Sorted by ${SORT_LABELS[sortMode]}. Click to change sort order.`}
          >
            <SwapVert className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>{SORT_LABELS[sortMode]}</span>
          </button>
        </div>

        <div className="mb-3 flex justify-center">
          <SiteDonut
            slices={slices}
            total={totalSeconds}
            size={184}
            hovered={highlighted}
            onHover={setHovered}
            animationKey="popup"
          />
        </div>

        <ul className="flex flex-col">
          <AnimatePresence initial={false}>{sorted.slice(0, SHOWN).map(row)}</AnimatePresence>
        </ul>
        <Reveal show={showAll}>
          <ul className="flex flex-col">{sorted.slice(SHOWN).map(row)}</ul>
        </Reveal>
        {list.length > SHOWN && (
          <button
            type="button"
            aria-expanded={showAll}
            onClick={() => setShowAll(!showAll)}
            className="mt-1 w-full cursor-pointer rounded-full py-1.5 text-xs font-medium text-[var(--primary)] transition-colors hover:bg-[var(--surface-container-high)]"
          >
            {showAll ? 'Show less' : `Show all ${list.length}`}
          </button>
        )}
      </section>
    </Rise>
  )
}
