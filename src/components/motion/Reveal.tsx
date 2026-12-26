import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'

/** Grows in and shrinks away, so nothing on the page appears or vanishes at once. */
export function Reveal({
  show,
  className = '',
  children,
}: {
  show: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          className={`overflow-hidden ${className}`}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
