import { Tooltip } from '@base-ui/react/tooltip'
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { Cell, Pie, PieChart } from 'recharts'
import { useEntranceAnimation } from '../hooks/useEntranceAnimation'
import { formatDuration } from '../lib/format'
import type { SliceItem } from '../lib/slices'
import { TIP_CLASS } from '../lib/tipClass'
import { ChartContainer, type ChartConfig } from './ui/chart'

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

/** The ring's edges, as shares of half the chart's width. */
const INNER = 0.68
const OUTER = 0.97

/** Lets a domain wrap after a dot instead of in the middle of a word. */
const breakAtDots = (name: string) => name.replaceAll('.', '.\u200b')

/** The donut on the dashboard and in the popup. A card by the pointer names the site. */
export function SiteDonut(props: SiteDonutProps) {
  const { slices, total, size, hovered, onHover, onSelect, animationKey } = props
  const animate = useEntranceAnimation(animationKey)
  const active = slices.find((slice) => slice.name === hovered)
  // The card follows the pointer, so it only shows while the pointer is on the chart.
  const [isOver, setIsOver] = useState(false)
  // "Other" is a bundle of sites, so it has no page of its own.
  const activeSite = active && active.key !== 'other' ? active.name : null
  const config: ChartConfig = Object.fromEntries(
    slices.map((slice) => [slice.key, { label: slice.name, color: slice.fill }]),
  )

  const chart = (
    <div
      className={`relative shrink-0 ${activeSite && onSelect ? 'cursor-pointer' : ''}`}
      style={{ width: size, height: size }}
      onMouseEnter={() => setIsOver(true)}
      onMouseLeave={() => {
        setIsOver(false)
        onHover(null)
      }}
      // Only the ring counts: the hole and the corners of the square clear the highlight.
      onMouseMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        const x = event.clientX - box.left - box.width / 2
        const y = event.clientY - box.top - box.height / 2
        const radius = Math.hypot(x, y) / (box.width / 2)
        if (radius < INNER || radius > OUTER) onHover(null)
      }}
      onClick={() => activeSite && onSelect?.(activeSite)}
    >
      <ChartContainer
        config={config}
        initialDimension={{ width: size, height: size }}
        className="aspect-square h-full w-full"
        aria-label="Donut chart showing share of active time for top domains"
      >
        <PieChart>
          <Pie
            key={animationKey}
            data={slices}
            dataKey="seconds"
            nameKey="name"
            startAngle={90}
            endAngle={-270}
            innerRadius={`${INNER * 100}%`}
            outerRadius={`${OUTER * 100}%`}
            cornerRadius={6}
            paddingAngle={slices.length > 1 ? 2 : 0}
            strokeWidth={0}
            isAnimationActive={animate}
            animationBegin={0}
            animationDuration={450}
            animationEasing="ease-out"
            onMouseEnter={(_, index) => onHover(slices[index]?.name ?? null)}
          >
            {slices.map((slice) => (
              <Cell
                key={slice.key}
                fill={slice.fill}
                fillOpacity={active && active.key !== slice.key ? 0.35 : 1}
                style={{ transition: 'fill-opacity 0.2s' }}
                stroke="none"
              />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>

      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active?.name ?? 'total'}
            className="absolute inset-0 flex flex-col items-center justify-center text-center"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.1 }}
          >
            {!active && (
              <span className="text-xs font-medium text-[var(--on-surface-variant)]">Total</span>
            )}
            <span
              className={`${size < 220 ? 'text-lg' : 'text-2xl'} leading-tight font-semibold text-[var(--on-surface)] tabular-nums`}
            >
              {formatDuration(active ? active.seconds : total)}
            </span>
            {active && (
              <span className="text-xs text-[var(--on-surface-variant)] tabular-nums">
                {active.percent}% of total
              </span>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )

  return (
    <Tooltip.Root open={isOver && Boolean(active)} trackCursorAxis="both">
      <Tooltip.Trigger render={chart} delay={0} closeOnClick={false} />
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={14} collisionPadding={8} className="z-[60]">
          <Tooltip.Popup
            className={`${TIP_CLASS} max-w-[240px] break-words font-medium transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none`}
          >
            {active && breakAtDots(active.name)}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
