import { AnimatePresence } from 'framer-motion'
import { ArrowDownward } from '@material-symbols-svg/react/rounded/icons/arrow-downward'
import { ArrowUpward } from '@material-symbols-svg/react/rounded/icons/arrow-upward'
import { ChevronRight } from '@material-symbols-svg/react/rounded/icons/chevron-right'
import { Search } from '@material-symbols-svg/react/rounded/icons/search'
import { SearchOff } from '@material-symbols-svg/react/rounded/icons/search-off'
import { UnfoldMore } from '@material-symbols-svg/react/rounded/icons/unfold-more'
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type SortingState,
} from '@tanstack/react-table'
import { Fragment, useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDuration } from '../../lib/format'
import { siteColor } from '../../lib/siteColor'
import type { SiteRow } from '../../lib/summary'
import { ChangeBadge } from './ChangeBadge'
import { ExcludeButton, SubdomainRow, withAverage } from './SubdomainRow'
import { Tip } from '../../components/ui/tooltip'

export interface DomainTableProps {
  sites: SiteRow[]
  previousSites: SiteRow[]
  totalSeconds: number
  group: boolean
  onGroupChange: (group: boolean) => void
  onSelectSite: (domain: string) => void
  onExcludeDomain: (domain: string) => void
  activeDomain?: string | null
}

interface DomainRow extends SiteRow {
  avgSeconds: number
}

const tableConfig = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
  },
})

const columnHelper = createColumnHelper<typeof tableConfig, DomainRow>()

export function DomainTable({
  sites,
  previousSites,
  totalSeconds,
  group,
  onGroupChange,
  onSelectSite,
  onExcludeDomain,
  activeDomain = null,
}: DomainTableProps) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'seconds', desc: true },
  ])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const rows: DomainRow[] = useMemo(
    () =>
      sites
        .filter(
          (site) =>
            site.domain.includes(normalizedQuery) ||
            site.children.some((child) => child.domain.includes(normalizedQuery)),
        )
        .map((site) => ({ ...site, ...withAverage(site) })),
    [sites, normalizedQuery],
  )

  const previousSeconds = useMemo(() => {
    const map = new Map<string, number>()
    for (const site of previousSites) {
      for (const child of site.children) map.set(child.domain, child.seconds)
      map.set(site.domain, site.seconds)
    }
    return map
  }, [previousSites])
  const canCompare = previousSites.length > 0

  const toggle = (domain: string) =>
    setExpanded((current) => {
      const next = new Set(current)
      if (!next.delete(domain)) next.add(domain)
      return next
    })

  const denominator = Math.max(1, totalSeconds)

  const columns = useMemo(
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
                    onClick={() => toggle(domain)}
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
    [activeDomain, denominator, expanded, onExcludeDomain, onSelectSite, canCompare, previousSeconds],
  )

  const table = useTable({
    features: tableConfig,
    columns,
    data: rows,
    state: { sorting },
    onSortingChange: setSorting,
  })

  const visibleRows = table.getRowModel().rows

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b border-[var(--outline-variant)]/50 pb-4">
        <div className="space-y-0.5">
          <CardTitle className="text-base font-semibold text-[var(--on-surface)]">
            Tracked Domains
          </CardTitle>
          <CardDescription className="text-xs text-[var(--on-surface-variant)]">
            {visibleRows.length} {visibleRows.length === 1 ? 'domain' : 'domains'} shown
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-4">
        <div className="relative w-56">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 fill-current text-[var(--on-surface-variant)]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search domains..."
            aria-label="Search tracked domains"
            className="h-9 rounded-[var(--radius-full)] bg-[var(--surface-container-highest)] pl-8 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[var(--on-surface-variant)] select-none">
          <Switch
            checked={group}
            onCheckedChange={(checked) => onGroupChange(Boolean(checked))}
            aria-label="Group subdomains"
          />
          <span>Group subdomains</span>
        </label>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {visibleRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[var(--radius-full)] bg-[var(--surface-container-high)] text-[var(--on-surface-variant)]">
              <SearchOff className="size-5 fill-current" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-[var(--on-surface)]">
              No matching domains
            </p>
            <p className="mt-1 max-w-sm text-xs text-[var(--on-surface-variant)]">
              {`No tracked domains match "${searchQuery.trim()}". Try clearing the search filter.`}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="border-[var(--outline-variant)]/50 hover:bg-transparent"
                >
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort()
                    const sortDir = header.column.getIsSorted()
                    const isRightAligned =
                      header.id === 'visits' ||
                      header.id === 'avgSeconds' ||
                      header.id === 'exclude'
                    const ariaSort =
                      sortDir === 'asc'
                        ? 'ascending'
                        : sortDir === 'desc'
                          ? 'descending'
                          : canSort
                            ? 'none'
                            : undefined

                    return (
                      <TableHead
                        key={header.id}
                        aria-sort={ariaSort}
                        className={`h-11 px-2 md:px-4 ${header.id === 'avgSeconds' ? 'hidden md:table-cell' : ''} text-xs font-medium text-[var(--on-surface-variant)] ${
                          isRightAligned ? 'text-right' : 'text-left'
                        }`}
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-[var(--radius-xs)] px-1 py-0.5 transition-colors hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${
                              isRightAligned ? 'ml-auto' : '-ml-1'
                            }`}
                          >
                            <table.FlexRender header={header} />
                            {sortDir === 'asc' ? (
                              <ArrowUpward
                                className="size-3.5 fill-current text-[var(--primary)]"
                                aria-hidden="true"
                              />
                            ) : sortDir === 'desc' ? (
                              <ArrowDownward
                                className="size-3.5 fill-current text-[var(--primary)]"
                                aria-hidden="true"
                              />
                            ) : (
                              <UnfoldMore
                                className="size-3.5 fill-current opacity-50"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                      </TableHead>
                    )
                  })}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {visibleRows.map((row) => (
                <Fragment key={row.id}>
                <TableRow
                  className="border-[var(--outline-variant)]/40 hover:bg-[var(--surface-container)]"
                >
                  {row.getAllCells().map((cell) => {
                    const isRightAligned =
                      cell.column.id === 'visits' ||
                      cell.column.id === 'avgSeconds' ||
                      cell.column.id === 'exclude'
                    return (
                      <TableCell
                        key={cell.id}
                        className={`px-2 py-3 md:px-4 ${cell.column.id === 'avgSeconds' ? 'hidden md:table-cell' : ''} ${isRightAligned ? 'text-right' : 'text-left'}`}
                      >
                        {/* Called, not mounted: a new cell component on each live tick would drop focus and clicks. */}
                        {typeof cell.column.columnDef.cell === 'function'
                          ? cell.column.columnDef.cell(cell.getContext())
                          : null}
                      </TableCell>
                    )
                  })}
                </TableRow>
                <AnimatePresence initial={false}>
                {expanded.has(row.original.domain) &&
                  row.original.children.map((child) => (
                    <SubdomainRow
                      key={child.domain}
                      stats={withAverage(child)}
                      total={denominator}
                      previous={canCompare ? (previousSeconds.get(child.domain) ?? 0) : null}
                      onSelect={onSelectSite}
                      onExclude={onExcludeDomain}
                    />
                  ))}
                </AnimatePresence>
                </Fragment>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
