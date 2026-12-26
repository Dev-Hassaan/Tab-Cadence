import { ChevronRight } from '@material-symbols-svg/react/rounded/icons/chevron-right'
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
} from '@tanstack/react-table'
import { useMemo } from 'react'
import { formatDuration } from '../../lib/format'
import { siteColor } from '../../lib/siteColor'
import type { SiteRow } from '../../lib/summary'
import { ChangeBadge } from './ChangeBadge'
import { ExcludeButton } from './SubdomainRow'
import { Tip } from '../../components/ui/tooltip'

export interface DomainRow extends SiteRow {
  avgSeconds: number
}

export const tableConfig = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
  },
})

const columnHelper = createColumnHelper<typeof tableConfig, DomainRow>()

interface ColumnOptions {
  activeDomain: string | null
  denominator: number
  expanded: ReadonlySet<string>
  onToggle: (domain: string) => void
  onExcludeDomain: (domain: string) => void
  onSelectSite: (domain: string) => void
  canCompare: boolean
  previousSeconds: ReadonlyMap<string, number>
}

export function useDomainColumns({
  activeDomain,
  denominator,
  expanded,
  onToggle,
  onExcludeDomain,
  onSelectSite,
  canCompare,
  previousSeconds,
}: ColumnOptions) {
  return useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('domain', {
          header: 'Domain',
          sortFn: 'alphanumeric',
          cell: (info) => {
            const domain = info.getValue()
            const { children } = info.row.original
            const isOpen = expanded.has(domain)
            const isActive =
              activeDomain === domain || children.some((child) => child.domain === activeDomain)
            return (
              <div className="flex min-w-0 items-center gap-2">
                {children.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => onToggle(domain)}
                    aria-expanded={isOpen}
                    aria-label={`${isOpen ? 'Hide' : 'Show'} subdomains of ${domain}`}
                    className="-ml-1 cursor-pointer rounded-[var(--radius-full)] p-0.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container-high)]"
                  >
                    <ChevronRight
                      className={`size-4 fill-current transition-transform ${isOpen ? 'rotate-90' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <span className="-ml-1 w-5 shrink-0" />
                )}
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[var(--radius-full)]"
                  style={{ backgroundColor: siteColor(domain) }}
                  aria-hidden="true"
                />
                <Tip content={`See the trend for ${domain}`}>
                  <button
                    type="button"
                    onClick={() => onSelectSite(domain)}
                    className="max-w-[140px] cursor-pointer truncate text-left font-medium text-[var(--on-surface)] hover:underline md:max-w-[260px]"
                  >
                    {domain}
                  </button>
                </Tip>
                {isActive && (
                  <Tip content="Currently active">
                    <span
                      className="h-2 w-2 shrink-0 rounded-[var(--radius-full)] bg-[var(--tertiary)]"
                      aria-label="Currently active"
                    />
                  </Tip>
                )}
              </div>
            )
          },
        }),
        columnHelper.accessor('seconds', {
          header: 'Time',
          sortFn: 'basic',
          sortDescFirst: true,
          cell: (info) => {
            const seconds = info.getValue()
            const share = Math.min(100, Math.round((seconds / denominator) * 100))
            return (
              <div className="flex min-w-[96px] flex-col gap-1 md:min-w-[168px]">
                <div className="tabular-nums flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-[var(--on-surface)]">
                    {formatDuration(seconds)}
                  </span>
                  <span className="flex items-center gap-2 text-[var(--on-surface-variant)]">
                    {canCompare && (
                      <ChangeBadge
                        seconds={seconds}
                        previous={previousSeconds.get(info.row.original.domain) ?? 0}
                      />
                    )}
                    {share}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-[var(--radius-full)] bg-[var(--surface-container-high)]">
                  <div
                    className="h-full rounded-[var(--radius-full)] bg-[var(--primary)] transition-[width] duration-300"
                    style={{ width: `${Math.max(seconds > 0 ? 2 : 0, share)}%` }}
                  />
                </div>
              </div>
            )
          },
        }),
        columnHelper.accessor('visits', {
          header: 'Visits',
          sortFn: 'basic',
          sortDescFirst: true,
          cell: (info) => (
            <span className="tabular-nums text-[var(--on-surface)]">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor('avgSeconds', {
          header: 'Avg / Visit',
          sortFn: 'basic',
          sortDescFirst: true,
          cell: (info) => (
            <span className="tabular-nums text-[var(--on-surface-variant)]">
              {formatDuration(info.getValue())}
            </span>
          ),
        }),
        columnHelper.display({
          id: 'exclude',
          header: 'Exclude',
          enableSorting: false,
          cell: (info) => {
            return (
              <ExcludeButton domain={info.row.original.domain} onExclude={onExcludeDomain} />
            )
          },
        }),
      ]),
    [activeDomain, denominator, expanded, onToggle, onExcludeDomain, onSelectSite, canCompare, previousSeconds],
  )
}
