import { AnimatePresence, motion } from 'framer-motion'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { getLocalDateKey } from '../../lib/format'
import { TIMEFRAME_LABELS, type CustomRange, type Timeframe } from '../../lib/period'

export interface PeriodPickerProps {
  timeframe: Timeframe
  custom: CustomRange
  onTimeframeChange: (timeframe: Timeframe) => void
  onCustomChange: (custom: CustomRange) => void
}

const inputClass =
  'h-9 w-full rounded-[var(--radius-full)] bg-[var(--surface-container-low)] px-3.5 text-sm text-[var(--on-surface)] scheme-light sm:w-36 dark:scheme-dark'

export function PeriodPicker({
  timeframe,
  custom,
  onTimeframeChange,
  onCustomChange,
}: PeriodPickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <AnimatePresence initial={false}>
        {timeframe === 'custom' && (
          <motion.div
            className="flex flex-wrap gap-2.5"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.18 }}
          >
            {(['from', 'to'] as const).map((end) => (
          <Input
            key={end}
            type="date"
            aria-label={end === 'from' ? 'From date' : 'To date'}
            value={custom[end]}
            max={getLocalDateKey()}
            onChange={(event) => onCustomChange({ ...custom, [end]: event.target.value })}
            className={inputClass}
          />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <Select value={timeframe} onValueChange={(value) => onTimeframeChange(value as Timeframe)}>
        <SelectTrigger
          aria-label="Select timeframe"
          className="h-9 min-w-[116px] rounded-[var(--radius-full)] bg-[var(--surface-container-low)] px-3.5 text-sm font-medium text-[var(--on-surface)]"
        >
          <SelectValue>{TIMEFRAME_LABELS[timeframe]}</SelectValue>
        </SelectTrigger>
        <SelectContent align="end">
          {Object.entries(TIMEFRAME_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
