import { useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'

/** True only just after mount or a `key` change, so charts never replay on live updates. */
export function useEntranceAnimation(key: string): boolean {
  const reduceMotion = useReducedMotion()
  const [settledKey, setSettledKey] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setSettledKey(key), 550)
    return () => window.clearTimeout(timer)
  }, [key])

  return !reduceMotion && settledKey !== key
}
