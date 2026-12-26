import { animate, useReducedMotion } from 'framer-motion'
import { useLayoutEffect, useState } from 'react'

interface CountUpProps {
  value: number
  format: (value: number) => string
  /** Counts up again when this changes. Live updates to `value` show at once. */
  replayKey?: string
}

export function CountUp({ value, format, replayKey = '' }: CountUpProps) {
  const reduceMotion = useReducedMotion()
  const [progress, setProgress] = useState(0)

  useLayoutEffect(() => {
    if (reduceMotion) return
    const controls = animate(0, 1, { duration: 0.4, ease: 'easeOut', onUpdate: setProgress })
    return () => controls.stop()
  }, [replayKey, reduceMotion])

  return <>{format(reduceMotion ? value : value * progress)}</>
}
