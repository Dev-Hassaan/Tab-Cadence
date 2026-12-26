import { ArrowDownward } from '@material-symbols-svg/react/rounded/icons/arrow-downward'
import { ArrowUpward } from '@material-symbols-svg/react/rounded/icons/arrow-upward'
import { Block } from '@material-symbols-svg/react/rounded/icons/block'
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
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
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
import type { DomainStats } from '../../types/tracking'

export interface DomainTableProps {
  domains: DomainStats[]
  totalSeconds: number
  onExcludeDomain: (domain: string) => void
  activeDomain?: string | null
}

interface DomainRow extends DomainStats {
  avgSeconds: number
}

const NOISY_SUBDOMAIN_PREFIXES = [
  'accounts.',
  'auth.',
  'login.',
  'sso.',
  'oauth.',
  'signin.',
  'cdn.',
  'static.',
]

const tableConfig = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
  },
})

const columnHelper = createColumnHelper<typeof tableConfig, DomainRow>()

function isNoisySubdomain(domain: string): boolean {
  const normalized = domain.toLowerCase()
  return NOISY_SUBDOMAIN_PREFIXES.some((prefix) => normalized.startsWith(prefix))
}

export function DomainTable({
  domains,
  totalSeconds,
  onExcludeDomain,
  activeDomain = null,
}: DomainTableProps) {
  const [hideNoisy, setHideNoisy] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'seconds', desc: true },
  ])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const { rows, hiddenNoisyCount } = useMemo(() => {
    let noisyHidden = 0
    const nextRows: DomainRow[] = []

    for (const item of domains) {
      if (normalizedQuery && !item.domain.toLowerCase().includes(normalizedQuery)) {
        continue
      }
      if (hideNoisy && isNoisySubdomain(item.domain)) {
        noisyHidden += 1
        continue
      }
      nextRows.push({
        ...item,
        avgSeconds: item.visits > 0 ? Math.round(item.seconds / item.visits) : 0,
      })
    }

    return { rows: nextRows, hiddenNoisyCount: noisyHidden }
  }, [domains, normalizedQuery, hideNoisy])

  const denominator = Math.max(1, totalSeconds)

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('domain', {
          header: 'Domain',
          sortFn: 'alphanumeric',
          cell: (info) => {
            const domain = info.getValue()
            const isActive = activeDomain === domain
            return (
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[var(--radius-full)]"
                  style={{ backgroundColor: siteColor(domain) }}
                  aria-hidden="true"
                />
                <span className="max-w-[140px] truncate md:max-w-[260px] font-medium text-[var(--on-surface)]">
                  {domain}
                </span>
                {isActive && (
                  <span
                    className="h-2 w-2 shrink-0 rounded-[var(--radius-full)] bg-[var(--tertiary)]"
                    title="Currently active"
                    aria-label="Currently active"
                  />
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
                  <span className="text-[var(--on-surface-variant)]">{share}%</span>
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
            const domain = info.row.original.domain
            return (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => onExcludeDomain(domain)}
                aria-label={`Exclude ${domain} from tracking`}
                title={`Exclude ${domain} from future tracking`}
                className="text-[var(--on-surface-variant)] hover:bg-[var(--error-container)] hover:text-[var(--on-error-container)]"
              >
                <Block className="size-4 fill-current" aria-hidden="true" />
              </Button>
            )
          },
        }),
      ]),
    [activeDomain, denominator, onExcludeDomain],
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
            {hiddenNoisyCount > 0 ? ` · ${hiddenNoisyCount} noisy hidden` : ''}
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
            checked={hideNoisy}
            onCheckedChange={(checked) => setHideNoisy(Boolean(checked))}
            aria-label="Hide noisy subdomains"
          />
          <span>Hide noisy subdomains</span>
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
              {normalizedQuery
                ? `No tracked domains match "${searchQuery.trim()}". Try clearing the search filter.`
                : 'Turn off "Hide noisy subdomains" to view utility and sign-in domains.'}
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
                <TableRow
                  key={row.id}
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
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
