import { Reveal } from '../../components/motion/Reveal'
import { Error as ErrorIcon } from '@material-symbols-svg/react/rounded/icons/error'
import { Warning } from '@material-symbols-svg/react/rounded/icons/warning'
import type { StorageStatus } from '../../hooks/useStorageStatus'

const WARN_AT = 0.8

function formatMegabytes(bytes: number): string {
  return `${(bytes / 1_048_576).toFixed(bytes < 104_858 ? 2 : 1)} MB`
}

export function SaveErrorNotice({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-[var(--radius-md)] bg-[var(--error-container)] px-3.5 py-2.5 text-xs font-medium text-[var(--on-error-container)]"
    >
      <ErrorIcon className="size-4 shrink-0 fill-current" aria-hidden="true" />
      <span>
        Tab Cadence could not save ({message}). Export a backup, then turn on Auto-Prune or clear
        history to free space.
      </span>
    </p>
  )
}

export function StorageUsage({ status }: { status: StorageStatus }) {
  const share = Math.min(1, status.bytesUsed / status.quota)
  const isNearlyFull = share >= WARN_AT
  const percent = Math.round(share * 100)

  return (
    <div className="flex flex-col gap-2 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-[var(--on-surface)]">Space Used</p>
        <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">
          {formatMegabytes(status.bytesUsed)} of {formatMegabytes(status.quota)} ({percent}%)
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Storage space used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-[var(--radius-full)] bg-[var(--surface-container-highest)]"
      >
        <div
          className={`h-full rounded-[var(--radius-full)] ${isNearlyFull ? 'bg-[var(--error)]' : 'bg-[var(--primary)]'}`}
          style={{ width: `${Math.max(share * 100, 1)}%` }}
        />
      </div>
      <Reveal show={Boolean(isNearlyFull)}>
      {isNearlyFull && (
        <p className="flex items-center gap-2 text-xs font-medium text-[var(--error)]">
          <Warning className="size-4 shrink-0 fill-current" aria-hidden="true" />
          Storage is nearly full. Export a backup and turn on Auto-Prune Old Data.
        </p>
      )}
      </Reveal>
      {status.saveError && <SaveErrorNotice message={status.saveError} />}
    </div>
  )
}
