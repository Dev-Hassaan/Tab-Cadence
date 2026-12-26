import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

interface RiseProps {
  children: ReactNode
  /** Position in the page, so cards appear one after another. */
  order?: number
  className?: string
}

export function Rise({ children, order = 0, className }: RiseProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(order, 6) * 0.05, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}
