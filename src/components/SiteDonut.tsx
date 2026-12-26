import { AnimatePresence, motion } from 'framer-motion'
import { Cell, Pie, PieChart } from 'recharts'
import { useEntranceAnimation } from '../hooks/useEntranceAnimation'
import { formatDuration } from '../lib/format'
import type { SliceItem } from '../lib/slices'
import { SiteIcon } from './SiteIcon'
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

/** Lets a domain wrap after a dot instead of in the middle of a word. */
const breakAtDots = (name: string) => name.replaceAll('.', '.\u200b')

/** The donut on the dashboard and in the popup. Its middle describes the hovered site. */
export function SiteDonut(props: SiteDonutProps) {
  const { slices, total, size, hovered, onHover, onSelect, animationKey } = props
  const animate = useEntranceAnimation(animationKey)
  const active = slices.find((slice) => slice.name === hovered)
  // "Other" is a bundle of sites, so it has no icon or page of its own.
  const activeSite = active && active.key !== 'other' ? active.name : null
  const config: ChartConfig = Object.fromEntries(
    slices.map((slice) => [slice.key, { label: slice.name, color: slice.fill }]),
  )

  return (
    <div
      className={`relative shrink-0 ${activeSite && onSelect ? 'cursor-pointer' : ''}`}
      style={{ width: size, height: size }}
      onMouseLeave={() => onHover(null)}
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
            innerRadius="68%"
            outerRadius="97%"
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
            {activeSite && <SiteIcon domain={activeSite} size={Math.round(size * 0.15)} />}
            {/* Narrower than the hole, so a long name never touches the ring. */}
            <span className="mt-1 line-clamp-2 max-w-[54%] text-xs leading-tight font-medium break-words text-[var(--on-surface-variant)]">
              {active ? breakAtDots(active.name) : 'Total'}
            </span>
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
}
