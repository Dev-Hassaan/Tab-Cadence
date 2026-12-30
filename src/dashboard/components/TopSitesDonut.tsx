import { useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import { SiteDonut } from '../../components/SiteDonut'
import { SiteIcon } from '../../components/SiteIcon'
import type { DomainStats } from '../../types/tracking'
import { formatDuration } from '../../lib/format'
import { toSlices } from '../../lib/slices'

export interface TopSitesDonutProps {
  /** Longest first, already grouped. */
  sites: DomainStats[]
  totalSeconds: number
  periodKey: string
  onSelectSite: (domain: string) => void
}

export function TopSitesDonut({
  sites,
  totalSeconds,
  periodKey,
  onSelectSite,
}: TopSitesDonutProps) {
  // By name, so the highlight survives the live updates that rebuild the slices.
  const [hovered, setHovered] = useState<string | null>(null)
  const computedTotal =
    totalSeconds > 0 ? totalSeconds : sites.reduce((sum, entry) => sum + entry.seconds, 0)
  const slices = toSlices(sites, computedTotal)
  const active = slices.find((slice) => slice.name === hovered)
  const clearHover = () => setHovered(null)

  return (
    <Card className="@container">
      <CardHeader>
        <CardTitle className="text-[var(--on-surface)]">Top Sites</CardTitle>
        <CardDescription>Share of active time across domains</CardDescription>
      </CardHeader>
      <CardContent>
        {slices.length === 0 ? (
          <div className="flex h-[260px] flex-col items-center justify-center gap-3 text-center">
            <div
              className="flex h-36 w-36 items-center justify-center rounded-full border-[18px] border-[var(--surface-container-highest)]"
              aria-hidden="true"
            >
              <span className="tabular-nums text-sm font-semibold text-[var(--on-surface-variant)]">
                0m
              </span>
            </div>
            <p className="text-xs text-[var(--on-surface-variant)]">
              No tracked sites in this period yet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 @[560px]:flex-row @[560px]:gap-6 short:@[460px]:flex-row short:@[460px]:gap-6 lg:gap-10">
            <SiteDonut
              slices={slices}
              total={computedTotal}
              size={264}
              hovered={hovered}
              onHover={setHovered}
              onSelect={onSelectSite}
              animationKey={periodKey}
            />

            <ul
              className="flex w-full min-w-0 flex-1 flex-col gap-0.5 sm:gap-1 short:gap-0.5"
              aria-label="Top sites legend"
              onMouseLeave={clearHover}
            >
              {slices.map((slice) => {
                const isOther = slice.key === 'other'
                return (
                  <li key={slice.key}>
                    <button
                      type="button"
                      // Not `disabled`, which would also stop the row from highlighting.
                      aria-disabled={isOther}
                      onClick={() => !isOther && onSelectSite(slice.name)}
                      onMouseEnter={() => setHovered(slice.name)}
                      onFocus={() => setHovered(slice.name)}
                      onBlur={clearHover}
                      className={`flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-1.5 text-left transition-colors sm:gap-3 sm:px-3 sm:py-2 short:gap-2.5 short:px-2 short:py-1 ${isOther ? '' : 'cursor-pointer'} ${active?.key === slice.key ? 'bg-[var(--surface-container-high)]' : ''}`}
                    >
                      {isOther ? (
                        <span
                          className="size-7 shrink-0 rounded-full"
                          style={{ backgroundColor: slice.fill }}
                          aria-hidden="true"
                        />
                      ) : (
                        <SiteIcon domain={slice.name} size={28} />
                      )}
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="flex items-center justify-between gap-3 text-sm">
                          <span className="truncate font-medium text-[var(--on-surface)]">
                            {slice.name}
                          </span>
                          <span className="flex shrink-0 items-center gap-3 tabular-nums">
                            <span className="text-xs text-[var(--on-surface-variant)]">
                              {formatDuration(slice.seconds)}
                            </span>
                            <span className="min-w-[34px] text-right font-semibold text-[var(--on-surface)]">
                              {slice.percent}%
                            </span>
                          </span>
                        </span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-container-highest)]">
                          <span
                            className="block h-full rounded-full"
                            style={{ width: `${slice.percent}%`, backgroundColor: slice.fill }}
                          />
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
