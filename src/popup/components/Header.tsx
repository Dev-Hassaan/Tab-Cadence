import { DarkMode } from '@material-symbols-svg/react/rounded/icons/dark-mode'
import { Dashboard } from '@material-symbols-svg/react/rounded/icons/dashboard'
import { LightMode } from '@material-symbols-svg/react/rounded/icons/light-mode'
import { Timelapse } from '@material-symbols-svg/react/rounded/icons/timelapse'
import type { ThemeMode } from '../../types/tracking'
import { Tip } from '../../components/ui/tooltip'

interface HeaderProps {
  theme: ThemeMode
  isPreviewMode: boolean
  onToggleTheme: () => void
}

export function Header({ theme, isPreviewMode, onToggleTheme }: HeaderProps) {
  const isDark = theme === 'dark'

  const handleOpenDashboard = async () => {
    if (isPreviewMode || typeof chrome === 'undefined' || !chrome.tabs) {
      window.open('./dashboard.html#/dashboard', '_blank', 'noopener,noreferrer')
      return
    }

    const baseUrl = chrome.runtime.getURL('dashboard.html')
    try {
      const tabs = await chrome.tabs.query({ url: `${baseUrl}*` })
      const existing = tabs.find((tab) => tab.id !== undefined)
      if (existing && existing.id !== undefined) {
        await chrome.tabs.update(existing.id, { active: true })
        if (existing.windowId !== undefined) {
          await chrome.windows.update(existing.windowId, { focused: true })
        }
        return
      }
    } catch {
      // Fall through to opening a fresh dashboard tab.
    }

    await chrome.tabs.create({ url: `${baseUrl}#/dashboard` })
  }

  return (
    <header className="flex shrink-0 items-center justify-between px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary-container)] text-[var(--on-primary-container)]">
          <Timelapse className="h-5 w-5 fill-current" aria-hidden="true" />
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-[15px] font-semibold tracking-tight text-[var(--on-surface)]">
            Tab Cadence
          </h1>
          {isPreviewMode && (
            <span className="shrink-0 rounded-[var(--radius-full)] bg-[var(--secondary-container)] px-2 py-0.5 text-[10px] font-medium text-[var(--on-secondary-container)]">
              Preview
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Tip content={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-full)] text-[var(--on-surface-variant)] transition-colors hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          >
            {isDark ? (
              <LightMode className="h-5 w-5 fill-current" aria-hidden="true" />
            ) : (
              <DarkMode className="h-5 w-5 fill-current" aria-hidden="true" />
            )}
          </button>
        </Tip>

        <Tip content="Open Dashboard">
          <button
            type="button"
            onClick={() => void handleOpenDashboard()}
            aria-label="Open Dashboard"
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-full)] bg-[var(--secondary-container)] px-3 text-xs font-medium text-[var(--on-secondary-container)] transition-colors hover:bg-[var(--primary-container)] hover:text-[var(--on-primary-container)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          >
            <Dashboard className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Dashboard</span>
          </button>
        </Tip>
      </div>
    </header>
  )
}
