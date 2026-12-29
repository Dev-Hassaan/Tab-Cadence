import { motion, useReducedMotion } from 'framer-motion'
import { useEffect } from 'react'

interface SnackbarProps {
  message: string
  actionLabel?: string
  onAction?: () => void
  onClose: () => void
}

/** A short notice at the bottom of the page with an optional action. */
export function Snackbar({ message, actionLabel, onAction, onClose }: SnackbarProps) {
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const timer = window.setTimeout(onClose, 6000)
    return () => window.clearTimeout(timer)
  }, [message, onClose])

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.2 }}
      role="status"
      className="fixed bottom-6 left-1/2 z-50 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-4 rounded-[var(--radius-md)] bg-[var(--on-surface)] py-2 pr-2 pl-4 text-sm text-[var(--surface)] shadow-lg sm:max-w-[calc(100vw-7rem)] nav-bottom:bottom-[calc(5.25rem+env(safe-area-inset-bottom))]"
    >
      <span className="py-1">{message}</span>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 cursor-pointer rounded-[var(--radius-full)] px-3 py-1 font-semibold text-[var(--primary-container)] hover:bg-[var(--surface)]/10 focus-visible:outline-2 focus-visible:outline-[var(--primary-container)] dark:text-[var(--primary)]"
        >
          {actionLabel}
        </button>
      )}
    </motion.div>
  )
}
