import { Tooltip } from '@base-ui/react/tooltip'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Cell, Pie, PieChart } from 'recharts'
import { SiteIcon } from './SiteIcon'
import { ChartContainer, type ChartConfig } from './ui/chart'
import { useEntranceAnimation } from '../hooks/useEntranceAnimation'
import { formatDuration } from '../lib/format'
import type { SliceItem } from '../lib/slices'
import { TIP_CLASS } from '../lib/tipClass'

interface SiteDonutProps {
  slices: SliceItem[]
  total: number
  size: number
  /** The name of the highlighted slice. A name survives the live updates. */
  hovered: string | null
  onHover: (name: string | null) => void
  onSelect?: (domain: string) => void
  animationKey: string
}

// The card colour behind the chart in both places.
const SURFACE = 'var(--surface-container-low)'
const MARGIN = 5
const INNER = 0.68
const OUTER = 0.97
// Keeps a site with a few seconds visible and reachable.
const MIN_ANGLE = 4
// Smaller slices get no icon, because the circles would overlap.
const ICON_FROM_PERCENT = 7

/** Lets a domain wrap after a dot instead of in the middle of a word. */
const breakAtDots = (name: string) => name.replaceAll('.', '.\u200b')

/** The donut on the dashboard and in the popup. A card by the pointer describes the slice. */
export function SiteDonut(props: SiteDonutProps) {
  const { slices, total, size, hovered, onHover, onSelect, animationKey } = props
  const animate = useEntranceAnimation(animationKey)
  const containerRef = useRef<HTMLDivElement>(null)
  const [availableWidth, setAvailableWidth] = useState<number | null>(null)
  const [isShortViewport, setIsShortViewport] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerHeight <= 500,
  )

  useEffect(() => {
    const target = containerRef.current?.parentElement ?? containerRef.current
    if (!target || typeof ResizeObserver === 'undefined') return
    const update = () => {
      const next = Math.floor(target.getBoundingClientRect().width)
      if (next > 0) setAvailableWidth(next)
      setIsShortViewport(window.innerHeight <= 500)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(target)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  const active = slices.find((slice) => slice.name === hovered)
  // The card follows the pointer, so it only shows while the pointer is on the chart.
  const [isOver, setIsOver] = useState(false)
  // Remembered so the card keeps its text while it fades out.
  const [lastName, setLastName] = useState(hovered)
  if (hovered && hovered !== lastName) setLastName(hovered)
  const card = active ?? slices.find((slice) => slice.name === lastName)
  // "Other" is a bundle of sites, so it has no page of its own.
  const activeSite = active && active.key !== 'other' ? active.name : null
  const single = slices.length === 1
  const config: ChartConfig = Object.fromEntries(
    slices.map((slice) => [slice.key, { label: slice.name, color: slice.fill }]),
  )

  // The icon circles sit on the outer edge of the ring, so the chart needs a little more room.
  const baseCircle = size < 220 ? 34 : 48
  const basePad = baseCircle / 2 - MARGIN + 2
  const maxBox = size + basePad * 2
  const mobileCap = availableWidth !== null && availableWidth < 380 ? 228 : maxBox
  const shortCap = isShortViewport ? 256 : maxBox
  const targetBox =
    availableWidth !== null ? Math.min(maxBox, availableWidth, mobileCap, shortCap) : Math.min(maxBox, shortCap)
  const scale = targetBox / maxBox
  const effectiveSize = Math.max(120, Math.round(size * scale))
  const circle = Math.max(26, Math.round(baseCircle * scale))
  const pad = circle / 2 - MARGIN + 2
  const box = effectiveSize + pad * 2
  const inset = MARGIN + pad

  // Drawn over the chart and not as Recharts labels, which are rebuilt on every live tick
  // and would make the site icons flicker. The angles follow the same rule as the slices.
  const sum = slices.reduce((all, slice) => all + slice.seconds, 0)
  const shared = 360 - slices.length * MIN_ANGLE
  const sweeps = slices.map((slice) => MIN_ANGLE + (slice.seconds / Math.max(1, sum)) * shared)
  const icons = slices.map((slice, index) => {
    const before = sweeps.slice(0, index).reduce((all, sweep) => all + sweep, 0)
    // Clockwise from twelve o'clock.
    const angle = ((before + sweeps[index] / 2) * Math.PI) / 180
    const radius = (effectiveSize / 2 - MARGIN) * OUTER
    return { slice, x: box / 2 + radius * Math.sin(angle), y: box / 2 - radius * Math.cos(angle) }
  })

  // A slice keeps the highlight until another takes it, so the lines between slices never
  // blink. Only the hole and the area outside the ring clear it.
  const clearOffRing = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest('[data-icon]')) return
    const rect = event.currentTarget.getBoundingClientRect()
    const distance = Math.hypot(
      event.clientX - rect.left - rect.width / 2,
      event.clientY - rect.top - rect.height / 2,
    )
    const radius = effectiveSize / 2 - MARGIN
    if (distance < radius * INNER - 1 || distance > radius * OUTER + 1) onHover(null)
  }

  const chart = (
    <div
      className={`relative shrink-0 ${activeSite && onSelect ? 'cursor-pointer' : ''}`}
      style={{ width: box, height: box }}
      onMouseEnter={() => setIsOver(true)}
      onMouseMove={clearOffRing}
      onMouseLeave={() => {
        setIsOver(false)
        onHover(null)
      }}
      onClick={() => activeSite && onSelect?.(activeSite)}
    >
      <ChartContainer
        config={config}
        initialDimension={{ width: box, height: box }}
        className="aspect-square h-full w-full"
        aria-label="Donut chart showing share of active time for top domains"
      >
        <PieChart margin={{ top: inset, right: inset, bottom: inset, left: inset }}>
          <Pie
            key={animationKey}
            data={slices}
            dataKey="seconds"
            nameKey="name"
            startAngle={90}
            endAngle={-270}
            innerRadius={`${INNER * 100}%`}
            outerRadius={`${OUTER * 100}%`}
            cornerRadius={single ? 0 : 3}
            minAngle={MIN_ANGLE}
            stroke={SURFACE}
            strokeWidth={single ? 0 : 2}
            isAnimationActive={animate}
            animationBegin={0}
            animationDuration={450}
            animationEasing="ease-out"
            // On every move, so a missed or cleared highlight comes back at once.
            onMouseMove={(_: unknown, index: number) => onHover(slices[index]?.name ?? null)}
          >
            {slices.map((slice) => (
              <Cell
                key={slice.key}
                fill={slice.fill}
                fillOpacity={active && active.key !== slice.key ? 0.35 : 1}
                style={{ transition: 'fill-opacity 0.2s' }}
              />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>

      {icons
        .filter(({ slice }) => slice.percent >= ICON_FROM_PERCENT)
        .map(({ slice, x, y }) => {
          const faded = active && active.key !== slice.key
          return (
            <div
              key={slice.key}
              data-icon
              aria-hidden="true"
              onMouseMove={() => onHover(slice.name)}
              className={`absolute flex -translate-1/2 items-center justify-center rounded-full border-4 transition-colors ${animate ? 'animate-in fade-in fill-mode-both delay-450' : ''}`}
              style={{
                left: x,
                top: y,
                width: circle,
                height: circle,
                borderColor: faded ? `color-mix(in srgb, ${slice.fill} 35%, ${SURFACE})` : slice.fill,
                // Solid, so the ring never shows through a faded circle.
                backgroundColor: `color-mix(in srgb, ${slice.fill} 30%, ${SURFACE})`,
              }}
            >
              <span className={`flex transition-opacity ${faded ? 'opacity-40' : ''}`}>
                {slice.key === 'other' ? (
                  <span
                    className="size-3 rounded-full"
                    style={{ backgroundColor: slice.fill }}
                  />
                ) : (
                  <SiteIcon domain={slice.name} size={effectiveSize < 220 ? Math.max(14, Math.round(circle * 0.52)) : 24} />
                )}
              </span>
            </div>
          )
        })}

      <div
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
        aria-hidden="true"
      >
        <span className="text-xs font-medium text-[var(--on-surface-variant)]">Total</span>
        <span
          className={`${effectiveSize < 190 ? 'text-base' : effectiveSize < 220 ? 'text-lg' : 'text-2xl'} leading-tight font-semibold text-[var(--on-surface)] tabular-nums`}
        >
          {formatDuration(total)}
        </span>
      </div>
    </div>
  )

  return (
    <div ref={containerRef} className="flex w-full justify-center @[560px]:w-auto @[560px]:shrink-0 short:@[460px]:w-auto short:@[460px]:shrink-0">
      <Tooltip.Root open={isOver && Boolean(active)} trackCursorAxis="both">
        <Tooltip.Trigger render={chart} delay={0} closeOnClick={false} />
        <Tooltip.Portal>
          <Tooltip.Positioner sideOffset={14} collisionPadding={8} className="z-[60]">
            <Tooltip.Popup
              className={`${TIP_CLASS} max-w-[240px] transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none`}
            >
              {card && (
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2">
                  <span className="size-2 rounded-full" style={{ backgroundColor: card.fill }} />
                  <span className="font-medium break-words">{breakAtDots(card.name)}</span>
                  <span className="col-start-2 text-[var(--on-surface-variant)] tabular-nums">
                    {formatDuration(card.seconds)} · {card.percent || '<1'}%
                  </span>
                </div>
              )}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </div>
  )
}
