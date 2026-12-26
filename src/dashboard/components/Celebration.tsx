import { motion, useReducedMotion } from 'framer-motion'

const PIECES = Array.from({ length: 28 }, (_, index) => {
  const angle = (index / 28) * Math.PI * 2
  const distance = 120 + (index % 4) * 45
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    color: `var(--chart-${[1, 3, 4, 5, 7][index % 5]})`,
  }
})

/** One short burst of confetti. Nothing is shown with Reduce Motion. */
export function Celebration() {
  const reduceMotion = useReducedMotion()
  if (reduceMotion) return null

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      {PIECES.map((piece, index) => (
        <motion.span
          key={index}
          className="absolute size-2.5 rounded-[2px]"
          style={{ backgroundColor: piece.color }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
          animate={{ x: piece.x, y: piece.y + 60, opacity: 0, rotate: 200, scale: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      ))}
    </div>
  )
}
