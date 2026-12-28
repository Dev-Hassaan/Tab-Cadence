import darkIcon from '../assets/brand-icon-dark.svg'
import lightIcon from '../assets/brand-icon-light.svg'
import { cn } from '../lib/utils'

/** The Tab Cadence mark. It fades between its light and dark versions with the theme. */
export function BrandIcon({ className }: { className?: string }) {
  const layer =
    'absolute inset-0 h-full w-full transition-opacity duration-300 motion-reduce:transition-none'

  return (
    <span className={cn('relative block shrink-0', className)} aria-hidden="true">
      <img src={lightIcon} alt="" className={`${layer} opacity-100 dark:opacity-0`} />
      <img src={darkIcon} alt="" className={`${layer} opacity-0 dark:opacity-100`} />
    </span>
  )
}
