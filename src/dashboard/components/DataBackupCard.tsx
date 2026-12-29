import { CheckCircle } from '@material-symbols-svg/react/rounded/icons/check-circle'
import { Database } from '@material-symbols-svg/react/rounded/icons/database'
import { Delete } from '@material-symbols-svg/react/rounded/icons/delete'
import { Download } from '@material-symbols-svg/react/rounded/icons/download'
import { Error as ErrorIcon } from '@material-symbols-svg/react/rounded/icons/error'
import { Upload } from '@material-symbols-svg/react/rounded/icons/upload'
import { Warning } from '@material-symbols-svg/react/rounded/icons/warning'
import { useRef, useState, type ChangeEvent } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Reveal } from '../../components/motion/Reveal'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { UseDashboardDataResult } from '../../hooks/useDashboardData'
import { useStorageStatus } from '../../hooks/useStorageStatus'
import { readSessionLog } from '../../lib/sessionLog'
import type { BadgeLog, DailyRecord, SessionLog, TrackingSettings } from '../../types/tracking'
import { getLocalDateKey } from '../../lib/format'
import { StorageUsage } from './StorageUsage'

interface DataBackupCardProps {
  data: UseDashboardDataResult
}

type RetentionOption = 'forever' | '90' | '365'
type Feedback = { kind: 'success' | 'error'; message: string } | null

const RETENTION_LABELS: Record<RetentionOption, string> = {
  forever: 'Keep Forever',
  '90': '90 Days',
  '365': '1 Year',
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toRetentionOption(days: TrackingSettings['retentionDays']): RetentionOption {
  if (days === 90) return '90'
  if (days === 365) return '365'
  return 'forever'
}

export function DataBackupCard({ data }: DataBackupCardProps) {
  const { settings, rawDailyRecords } = data
  const [backupFeedback, setBackupFeedback] = useState<Feedback>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const storageStatus = useStorageStatus(rawDailyRecords)

  const retentionValue = toRetentionOption(settings.retentionDays)
  const dayCount = Object.keys(rawDailyRecords).length

  const handleExport = async () => {
    const today = getLocalDateKey()
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 2,
      dailyRecords: rawDailyRecords,
      badges: data.badges,
      sessions: data.isPreviewMode ? {} : await readSessionLog(),
      settings,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `tab-cadence-backup-${today}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setBackupFeedback({
      kind: 'success',
      message: `Exported ${dayCount} ${dayCount === 1 ? 'day' : 'days'} to tab-cadence-backup-${today}.json.`,
    })
  }

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setBackupFeedback(null)
    setIsImporting(true)
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isPlainObject(parsed) || !isPlainObject(parsed.dailyRecords)) {
        setBackupFeedback({
          kind: 'error',
          message: 'This file is not a valid Tab Cadence backup (missing dailyRecords object).',
        })
        return
      }
      const nextSettings = isPlainObject(parsed.settings)
        ? (parsed.settings as Partial<TrackingSettings>)
        : undefined
      const result = await data.importData(
        parsed.dailyRecords as Record<string, DailyRecord>,
        nextSettings,
        parsed.sessions as SessionLog | undefined,
        parsed.badges as BadgeLog | undefined,
      )
      if (!result.ok) {
        setBackupFeedback({
          kind: 'error',
          message: result.error ?? 'Could not import backup data.',
        })
        return
      }
      const imported = result.importedDays ?? Object.keys(parsed.dailyRecords).length
      setBackupFeedback({
        kind: 'success',
        message: `Imported ${imported} ${imported === 1 ? 'day' : 'days'} of browsing history.`,
      })
    } catch {
      setBackupFeedback({
        kind: 'error',
        message: 'Could not read that JSON file. Please pick a valid Tab Cadence backup.',
      })
    } finally {
      setIsImporting(false)
    }
  }

  const handleClearHistory = async () => {
    setIsClearing(true)
    try {
      const result = await data.clearHistory()
      setClearDialogOpen(false)
      if (result.ok) {
        setBackupFeedback({ kind: 'success', message: 'All browsing history has been cleared.' })
      } else {
        setBackupFeedback({ kind: 'error', message: result.error ?? 'Could not clear history.' })
      }
    } finally {
      setIsClearing(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base text-[var(--on-surface)]">
          <Database className="size-4 fill-current text-[var(--primary)]" aria-hidden="true" />
          Data &amp; Backup (100% Local)
        </CardTitle>
        <CardDescription className="text-xs text-[var(--on-surface-variant)]">
          Your history never leaves your browser unless you export a backup file.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y divide-[var(--outline-variant)]/40">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[var(--on-surface)]">Auto-Prune Old Data</p>
            <p className="text-xs text-[var(--on-surface-variant)]">
              Automatically remove history older than this window.
            </p>
          </div>
          <Select
            value={retentionValue}
            onValueChange={(value) => {
              const nextDays = value === '90' ? 90 : value === '365' ? 365 : null
              void data.updateSettings({ retentionDays: nextDays })
            }}
          >
            <SelectTrigger
              aria-label="Auto-prune old data"
              className="h-9 min-w-[144px] rounded-[var(--radius-full)] bg-[var(--surface-container-highest)] px-3.5 text-sm"
            >
              <SelectValue>{RETENTION_LABELS[retentionValue]}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="forever">Keep Forever</SelectItem>
              <SelectItem value="90">90 Days</SelectItem>
              <SelectItem value="365">1 Year</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <StorageUsage status={storageStatus} />

        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[var(--on-surface)]">JSON Backup</p>
            <p className="text-xs text-[var(--on-surface-variant)]">
              Save or restore your {dayCount} {dayCount === 1 ? 'day' : 'days'} of history.
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExport()}
              className="h-9 w-full rounded-[var(--radius-full)] px-3 sm:w-auto sm:px-4"
            >
              <Download className="size-4 fill-current" aria-hidden="true" />
              Export JSON
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
              aria-label="Import backup JSON file"
            />
            <Button
              type="button"
              variant="outline"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 w-full rounded-[var(--radius-full)] px-3 sm:w-auto sm:px-4"
            >
              <Upload className="size-4 fill-current" aria-hidden="true" />
              {isImporting ? 'Importing...' : 'Import JSON'}
            </Button>
          </div>
        </div>

        <Reveal show={backupFeedback !== null}>
        {backupFeedback && (
          <div
            role={backupFeedback.kind === 'error' ? 'alert' : 'status'}
            className={`my-2 flex items-center gap-2 rounded-[var(--radius-md)] px-3.5 py-2.5 text-xs font-medium ${
              backupFeedback.kind === 'error'
                ? 'bg-[var(--error-container)] text-[var(--on-error-container)]'
                : 'bg-[var(--tertiary-container)] text-[var(--on-tertiary-container)]'
            }`}
          >
            {backupFeedback.kind === 'error' ? (
              <ErrorIcon className="size-4 shrink-0 fill-current" aria-hidden="true" />
            ) : (
              <CheckCircle className="size-4 shrink-0 fill-current" aria-hidden="true" />
            )}
            <span>{backupFeedback.message}</span>
          </div>
        )}
        </Reveal>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[var(--error)]">
              Danger Zone — Clear All History
            </p>
            <p className="text-xs text-[var(--on-surface-variant)]">
              Permanently deletes all tracked days from local Chrome storage.
            </p>
          </div>

          <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
            <AlertDialogTrigger
              render={
                <Button
                  type="button"
                  variant="destructive"
                  className="h-9 w-full rounded-[var(--radius-full)] bg-[var(--error-container)] px-4 text-[var(--on-error-container)] hover:bg-[var(--error)] hover:text-[var(--on-error)] sm:w-auto"
                />
              }
            >
              <Delete className="size-4 fill-current" aria-hidden="true" />
              Clear All History
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogMedia className="bg-[var(--error-container)] text-[var(--on-error-container)]">
                  <Warning className="size-5 fill-current" aria-hidden="true" />
                </AlertDialogMedia>
                <AlertDialogTitle>Clear all browsing history?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently removes all {dayCount} {dayCount === 1 ? 'day' : 'days'} of tracked
                  activity from Chrome. Export a JSON backup first if you might want it later.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  disabled={isClearing}
                  onClick={() => void handleClearHistory()}
                  className="bg-[var(--error)] text-[var(--on-error)] hover:bg-[var(--error)]/90"
                >
                  {isClearing ? 'Clearing...' : 'Yes, clear history'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  )
}
