import { ChevronLeft } from '@material-symbols-svg/react/rounded/icons/chevron-left'
import { ChevronRight } from '@material-symbols-svg/react/rounded/icons/chevron-right'
import { Button } from '@/components/ui/button'

interface TablePagerProps {
  pageIndex: number
  pageCount: number
  pageSize: number
  total: number
  onPageChange: (index: number) => void
}

/** "11–20 of 37" with previous and next buttons. */
export function TablePager({ pageIndex, pageCount, pageSize, total, onPageChange }: TablePagerProps) {
  const first = pageIndex * pageSize + 1
  const last = Math.min(total, first + pageSize - 1)
  const buttons = [
    { label: 'Previous page', Icon: ChevronLeft, target: pageIndex - 1 },
    { label: 'Next page', Icon: ChevronRight, target: pageIndex + 1 },
  ]
  return (
    <nav
      aria-label="Domain table pages"
      className="flex items-center justify-end gap-3 border-t border-[var(--outline-variant)]/50 px-4 py-2 text-xs text-[var(--on-surface-variant)]"
    >
      <span className="tabular-nums" aria-live="polite">
        {first}–{last} of {total}
      </span>
      <div className="flex gap-1">
        {buttons.map(({ label, Icon, target }) => (
          <Button
            key={label}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            disabled={target < 0 || target >= pageCount}
            onClick={() => onPageChange(target)}
            className="rounded-[var(--radius-full)] hover:bg-[var(--surface-container-high)]"
          >
            <Icon className="size-4 fill-current" aria-hidden="true" />
          </Button>
        ))}
      </div>
    </nav>
  )
}
