import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDownward } from '@material-symbols-svg/react/rounded/icons/arrow-downward'
import { ArrowUpward } from '@material-symbols-svg/react/rounded/icons/arrow-upward'
import { ChevronRight } from '@material-symbols-svg/react/rounded/icons/chevron-right'
import { Search } from '@material-symbols-svg/react/rounded/icons/search'
import { SearchOff } from '@material-symbols-svg/react/rounded/icons/search-off'
import { SwapVert } from '@material-symbols-svg/react/rounded/icons/swap-vert'
import { UnfoldMore } from '@material-symbols-svg/react/rounded/icons/unfold-more'
import { useTable, type SortingState } from '@tanstack/react-table'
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
import type { SiteRow } from '../../lib/summary'
import { formatDuration } from '../../lib/format'
import { siteColor } from '../../lib/siteColor'
import { Reveal } from '../../components/motion/Reveal'
import { SiteIcon } from '../../components/SiteIcon'
import { tableConfig, useDomainColumns, type DomainRow } from './domainColumns'
import { ExcludeButton, SubdomainRow, withAverage } from './SubdomainRow'
import { TablePager } from './TablePager'

export interface DomainTableProps {
  sites: SiteRow[]
  previousSites: SiteRow[]
  totalSeconds: number
  /** Changes with the chosen period, which sends the table back to page 1. */
  periodKey: string
  group: boolean
  onGroupChange: (group: boolean) => void
  onSelectSite: (domain: string) => void
  onExcludeDomain: (domain: string) => void
  activeDomain?: string | null
}

const PAGE_SIZE = 10
/** The height of one site row, used to keep the pager still on a short last page. */
const ROW_HEIGHT = 53

const FadingBody = motion.create(TableBody)

export function DomainTable({
  sites,
  previousSites,
  totalSeconds,
  periodKey,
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

  const columns = useDomainColumns({
    activeDomain,
    denominator,
    expanded,
    onToggle: toggle,
    onExcludeDomain,
    onSelectSite,
    canCompare,
    previousSeconds,
  })

  // A page number only counts for the list it was chosen in. A new search, order,
  // period or grouping starts over, while live updates leave the page alone.
  const listKey = JSON.stringify([periodKey, normalizedQuery, sorting, group])
  const [page, setPage] = useState({ listKey, index: 0 })
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const pageIndex = page.listKey === listKey ? Math.min(page.index, pageCount - 1) : 0

  const table = useTable({
    features: tableConfig,
    columns,
    data: rows,
    state: { sorting, pagination: { pageIndex, pageSize: PAGE_SIZE } },
    onSortingChange: setSorting,
    autoResetPageIndex: false,
  })

  const visibleRows = table.getRowModel().rows

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2.5 border-b border-[var(--outline-variant)]/50 pb-3 sm:gap-4 sm:pb-4">
        <div className="space-y-0.5">
          <CardTitle className="text-base font-semibold text-[var(--on-surface)]">
            Tracked Domains
          </CardTitle>
          <CardDescription className="text-xs text-[var(--on-surface-variant)]">
            {rows.length} {rows.length === 1 ? 'domain' : 'domains'} shown
          </CardDescription>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:gap-4">
        <div className="relative w-full sm:w-56">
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

        <div className="flex w-full items-center justify-between gap-2.5 sm:w-auto sm:justify-start">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[var(--on-surface-variant)] select-none">
            <Switch
              checked={group}
              onCheckedChange={(checked) => onGroupChange(Boolean(checked))}
              aria-label="Group subdomains"
            />
            <span>Group subdomains</span>
          </label>

          {(() => {
            const currentId = sorting[0]?.id ?? 'seconds'
            const labels: Record<string, string> = {
              seconds: 'Time',
              visits: 'Visits',
              domain: 'Domain',
              avgSeconds: 'Avg',
            }
            const nextMap: Record<string, SortingState> = {
              seconds: [{ id: 'visits', desc: true }],
              visits: [{ id: 'domain', desc: false }],
              domain: [{ id: 'seconds', desc: true }],
              avgSeconds: [{ id: 'seconds', desc: true }],
            }
            const currentLabel = labels[currentId] ?? 'Time'
            return (
              <button
                type="button"
                onClick={() => setSorting(nextMap[currentId] ?? [{ id: 'seconds', desc: true }])}
                aria-label={`Sorted by ${currentLabel}. Tap to change sort order.`}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-[var(--radius-full)] bg-[var(--surface-container-highest)] px-2.5 py-1.5 text-xs font-medium text-[var(--on-surface-variant)] transition-colors hover:text-[var(--on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] sm:hidden"
              >
                <SwapVert className="size-3.5 fill-current" aria-hidden="true" />
                <span>{currentLabel}</span>
              </button>
            )
          })()}
        </div>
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
          <>
          <div className="sm:hidden">
            <ul className="divide-y divide-[var(--outline-variant)]/40" aria-label="Tracked domains list">
              {visibleRows.map((row) => {
                const site = row.original
                const pct = Math.min(100, Math.round((site.seconds / denominator) * 100))
                const hasChildren = site.children.length > 0
                const isOpen = expanded.has(site.domain)
                const isActive =
                  activeDomain === site.domain ||
                  site.children.some((child) => child.domain === activeDomain)
                return (
                  <li key={row.id}>
                    <div className="flex w-full items-center gap-1 pr-3 pl-1.5 transition-colors hover:bg-[var(--surface-container)]">
                      {hasChildren ? (
                        <button
                          type="button"
                          onClick={() => toggle(site.domain)}
                          aria-expanded={isOpen}
                          aria-label={`${isOpen ? 'Hide' : 'Show'} subdomains of ${site.domain}`}
                          className="flex h-10 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-full)] text-[var(--on-surface-variant)] hover:bg-[var(--surface-container-high)] focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
                        >
                          <ChevronRight
                            className={`size-4 fill-current transition-transform ${isOpen ? 'rotate-90' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      ) : (
                        <span className="w-7 shrink-0" aria-hidden="true" />
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectSite(site.domain)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-2.5 text-left active:bg-[var(--surface-container-high)]"
                      >
                        <SiteIcon domain={site.domain} size={24} />
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="flex items-center justify-between gap-2 text-xs">
                            <span className="flex min-w-0 items-center gap-1.5 font-medium text-[var(--on-surface)]">
                              <span className="truncate">{site.domain}</span>
                              {hasChildren && (
                                <span className="shrink-0 rounded-[var(--radius-full)] bg-[var(--surface-container-high)] px-1.5 text-[10px] font-medium text-[var(--on-surface-variant)] tabular-nums">
                                  {site.children.length}
                                </span>
                              )}
                              {isActive && (
                                <span
                                  className="inline-block size-1.5 shrink-0 rounded-full bg-[var(--tertiary)]"
                                  aria-label="Currently active"
                                />
                              )}
                            </span>
                            <span className="flex shrink-0 items-center gap-2 tabular-nums">
                              <span className="text-[var(--on-surface-variant)]">{pct}%</span>
                              <span className="min-w-[44px] text-right font-semibold text-[var(--on-surface)]">
                                {formatDuration(site.seconds)}
                              </span>
                            </span>
                          </span>
                          <span className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-container-highest)]">
                            <span
                              className="block h-full rounded-full"
                              style={{
                                width: `${Math.max(2, pct)}%`,
                                backgroundColor: siteColor(site.domain),
                              }}
                            />
                          </span>
                        </span>
                      </button>
                      <ExcludeButton domain={site.domain} onExclude={onExcludeDomain} />
                    </div>
                    <AnimatePresence initial={false}>
                      {isOpen && hasChildren && (
                        <motion.ul
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          className="overflow-hidden border-t border-[var(--outline-variant)]/30 bg-[var(--surface-container)]/50"
                          aria-label={`${site.domain} subdomains`}
                        >
                          {site.children.map((child) => {
                            const childPct = Math.min(100, Math.round((child.seconds / denominator) * 100))
                            return (
                              <li key={child.domain} className="flex items-center gap-1 pr-3 transition-colors hover:bg-[var(--surface-container-high)]">
                                <button
                                  type="button"
                                  onClick={() => onSelectSite(child.domain)}
                                  className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 py-2 pl-11 text-left text-xs"
                                >
                                  <span className="min-w-0 truncate text-[var(--on-surface-variant)]">
                                    {child.domain}
                                  </span>
                                  <span className="flex shrink-0 items-center gap-2 tabular-nums">
                                    <span className="text-[var(--on-surface-variant)]">{childPct}%</span>
                                    <span className="min-w-[44px] text-right font-medium text-[var(--on-surface)]">
                                      {formatDuration(child.seconds)}
                                    </span>
                                  </span>
                                </button>
                                <ExcludeButton domain={child.domain} onExclude={onExcludeDomain} />
                              </li>
                            )
                          })}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="hidden sm:block">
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

              <AnimatePresence mode="wait" initial={false}>
              <FadingBody
                key={pageIndex}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
              >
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
                {pageCount > 1 && visibleRows.length < PAGE_SIZE && (
                  <tr aria-hidden="true" style={{ height: (PAGE_SIZE - visibleRows.length) * ROW_HEIGHT }} />
                )}
              </FadingBody>
              </AnimatePresence>
            </Table>
          </div>
          </>
        )}
        <Reveal show={pageCount > 1}>
          <TablePager
            pageIndex={pageIndex}
            pageCount={pageCount}
            pageSize={PAGE_SIZE}
            total={rows.length}
            onPageChange={(index) => setPage({ listKey, index })}
          />
        </Reveal>
      </CardContent>
    </Card>
  )
}
