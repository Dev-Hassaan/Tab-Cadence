import { Reveal } from '../../components/motion/Reveal'
import { Add } from '@material-symbols-svg/react/rounded/icons/add'
import { Block } from '@material-symbols-svg/react/rounded/icons/block'
import { Close } from '@material-symbols-svg/react/rounded/icons/close'
import { Palette } from '@material-symbols-svg/react/rounded/icons/palette'
import { Schedule } from '@material-symbols-svg/react/rounded/icons/schedule'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Rise } from '../../components/motion/Rise'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import type { UseDashboardDataResult } from '../../hooks/useDashboardData'
import type { ThemePreference, TrackingSettings } from '../../types/tracking'
import { DataBackupCard } from './DataBackupCard'
import { GoalsCard } from './GoalsCard'

export interface SettingsPageProps {
  data: UseDashboardDataResult
}

type IdleTimeout = TrackingSettings['idleTimeoutSeconds']

const IDLE_LABELS: Record<string, string> = {
  '30': '30 seconds',
  '60': '60 seconds',
  '120': '2 minutes',
  '300': '5 minutes',
}

const SOUND_SETTINGS = [
  {
    key: 'trackWatching',
    label: 'Count Watching',
    help: 'Keep counting hands-off while the tab you are on plays sound.',
  },
  {
    key: 'trackListening',
    label: 'Track Listening',
    help: 'Record sound from other tabs separately. It is never added to active time.',
  },
] as const

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
}

function normalizeDomain(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed || /\s/.test(trimmed)) return null
  try {
    const url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) {
      return null
    }
    return host
  } catch {
    return null
  }
}

export function SettingsPage({ data }: SettingsPageProps) {
  const { settings, themePreference } = data
  const [domainInput, setDomainInput] = useState('')
  const [domainError, setDomainError] = useState<string | null>(null)

  const handleAddDomain = async (event: FormEvent) => {
    event.preventDefault()
    const normalized = normalizeDomain(domainInput)
    if (!normalized) {
      setDomainError('Enter a valid domain like example.com or paste a web URL.')
      return
    }
    if (settings.excludedDomains.includes(normalized)) {
      setDomainError(`${normalized} is already in your excluded list.`)
      return
    }
    setDomainError(null)
    const result = await data.updateSettings({
      excludedDomains: [...settings.excludedDomains, normalized],
    })
    if (result.ok) setDomainInput('')
    else setDomainError(result.error ?? 'Could not save excluded domain.')
  }

  const handleRemoveDomain = (domain: string) => {
    setDomainError(null)
    void data.updateSettings({
      excludedDomains: settings.excludedDomains.filter((item) => item !== domain),
    })
  }

  return (
    <section className="mx-auto flex w-full max-w-[680px] flex-col gap-4 sm:gap-6 short:gap-3">
      <header className="space-y-0.5 sm:space-y-1 short:space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--on-surface)] sm:text-2xl short:text-xl">
            Settings
          </h1>
          {data.isPreviewMode && (
            <span className="rounded-[var(--radius-full)] bg-[var(--secondary-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--on-secondary-container)]">
              Preview Mode
            </span>
          )}
        </div>
        <p className="text-sm text-[var(--on-surface-variant)]">
          Manage tracking behavior, site exclusions, appearance, and local backups.
        </p>
      </header>

      <Rise order={0}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-[var(--on-surface)]">
            <Schedule className="size-4 fill-current text-[var(--primary)]" aria-hidden="true" />
            Tracking &amp; Idle
          </CardTitle>
          <CardDescription className="text-xs text-[var(--on-surface-variant)]">
            Control when Tab Cadence records active tab time.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col divide-y divide-[var(--outline-variant)]/40">
          <div className="flex items-center justify-between gap-4 pb-4">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-[var(--on-surface)]">Pause All Tracking</p>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Temporarily stop counting new browsing time across all tabs.
              </p>
            </div>
            <Switch
              checked={settings.isTrackingPaused}
              onCheckedChange={(checked) => {
                void data.updateSettings({ isTrackingPaused: Boolean(checked) })
              }}
              aria-label="Pause all tracking"
            />
          </div>

          {SOUND_SETTINGS.map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4 py-4">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-[var(--on-surface)]">{item.label}</p>
                <p className="text-xs text-[var(--on-surface-variant)]">{item.help}</p>
              </div>
              <Switch
                checked={settings[item.key]}
                onCheckedChange={(checked) => {
                  void data.updateSettings({ [item.key]: Boolean(checked) })
                }}
                aria-label={item.label}
              />
            </div>
          ))}

          <div className="flex items-center justify-between gap-4 py-4">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-[var(--on-surface)]">
                Show Time on the Toolbar Icon
              </p>
              <p className="text-xs text-[var(--on-surface-variant)]">
                See today&apos;s time on the current site without opening the popup.
              </p>
            </div>
            <Switch
              checked={settings.showTimeBadge}
              onCheckedChange={(checked) => {
                void data.updateSettings({ showTimeBadge: Boolean(checked) })
              }}
              aria-label="Show time on the toolbar icon"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-[var(--on-surface)]">Idle Timeout</p>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Pause counting after no mouse or keyboard activity.
              </p>
            </div>
            <Select
              value={String(settings.idleTimeoutSeconds)}
              onValueChange={(value) => {
                const parsed = Number(value)
                if (parsed === 30 || parsed === 60 || parsed === 120 || parsed === 300) {
                  void data.updateSettings({ idleTimeoutSeconds: parsed as IdleTimeout })
                }
              }}
            >
              <SelectTrigger
                aria-label="Idle timeout"
                className="h-9 min-w-[136px] rounded-[var(--radius-full)] bg-[var(--surface-container-highest)] px-3.5 text-sm"
              >
                <SelectValue>{IDLE_LABELS[String(settings.idleTimeoutSeconds)]}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="30">30s</SelectItem>
                <SelectItem value="60">60s</SelectItem>
                <SelectItem value="120">2m</SelectItem>
                <SelectItem value="300">5m</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      </Rise>

      <Rise order={1}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-[var(--on-surface)]">
            <Block className="size-4 fill-current text-[var(--primary)]" aria-hidden="true" />
            Excluded Domains
          </CardTitle>
          <CardDescription className="text-xs text-[var(--on-surface-variant)]">
            Matching domains and their subdomains are skipped from future tracking.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form onSubmit={(e) => void handleAddDomain(e)} className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="text"
              value={domainInput}
              onChange={(event) => {
                setDomainInput(event.target.value)
                if (domainError) setDomainError(null)
              }}
              placeholder="e.g. bank.example.com or https://news.ycombinator.com"
              aria-label="Domain to exclude"
              className="h-9 flex-1 rounded-[var(--radius-full)] bg-[var(--surface-container-highest)] px-3.5 text-sm"
            />
            <Button type="submit" className="h-9 shrink-0 rounded-[var(--radius-full)] px-4">
              <Add className="size-4 fill-current" aria-hidden="true" />
              Add
            </Button>
          </form>

          <Reveal show={Boolean(domainError)}>
          {domainError && (
            <p role="alert" className="text-xs font-medium text-[var(--error)]">
              {domainError}
            </p>
          )}
          </Reveal>

          {settings.excludedDomains.length === 0 ? (
            <p className="text-xs text-[var(--on-surface-variant)]">No domains excluded yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2" aria-label="Excluded domains list">
              {settings.excludedDomains.map((domain) => (
                <li
                  key={domain}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] bg-[var(--secondary-container)] py-1 pr-1.5 pl-3 text-xs font-medium text-[var(--on-secondary-container)]"
                >
                  <span className="max-w-[220px] truncate">{domain}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDomain(domain)}
                    aria-label={`Remove ${domain} from excluded domains`}
                    className="flex size-5 cursor-pointer items-center justify-center rounded-[var(--radius-full)] transition-colors hover:bg-[var(--on-secondary-container)]/15 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--primary)]"
                  >
                    <Close className="size-3.5 fill-current" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      </Rise>

      <Rise order={2}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-[var(--on-surface)]">
            <Palette className="size-4 fill-current text-[var(--primary)]" aria-hidden="true" />
            Appearance
          </CardTitle>
          <CardDescription className="text-xs text-[var(--on-surface-variant)]">
            Choose how Tab Cadence looks across the popup and dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-[var(--on-surface)]">Theme Mode</p>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Follow your device setting or lock Light or Dark mode.
              </p>
            </div>
            <Select
              value={themePreference}
              onValueChange={(value) => {
                if (value === 'system' || value === 'light' || value === 'dark') {
                  void data.setTheme(value)
                }
              }}
            >
              <SelectTrigger
                aria-label="Theme mode"
                className="h-9 min-w-[136px] rounded-[var(--radius-full)] bg-[var(--surface-container-highest)] px-3.5 text-sm"
              >
                <SelectValue>{THEME_LABELS[themePreference]}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="system">System</SelectItem>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      </Rise>

      <Rise order={3}>
        <GoalsCard data={data} />
      </Rise>

      <Rise order={4}>
        <DataBackupCard data={data} />
      </Rise>
    </section>
  )
}
