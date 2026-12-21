import { useCallback, useEffect, useMemo, useState } from 'react'
import { createMockLiveState } from '../data/mockStats'
import type {
  ActiveSession,
  DailyRecord,
  LiveTrackingState,
  ThemeMode,
} from '../types/tracking'

function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function createEmptyTodayRecord(): DailyRecord {
  return {
    date: getLocalDateKey(),
    totalSeconds: 0,
    domains: {},
  }
}

function isExtensionRuntime(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    Boolean(chrome.runtime?.id) &&
    Boolean(chrome.storage?.local)
  )
}

function getSystemTheme(): ThemeMode {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark'
  }
  return 'light'
}

export interface UseLiveStatsResult {
  liveState: LiveTrackingState
  displayTodayStats: DailyRecord
  currentSessionSeconds: number
  isPreviewMode: boolean
  isLoading: boolean
  theme: ThemeMode
  toggleTheme: () => void
}

export function useLiveStats(): UseLiveStatsResult {
  const isPreviewMode = !isExtensionRuntime()
  const [now, setNow] = useState(() => Date.now())
  const [isLoading, setIsLoading] = useState(!isPreviewMode)
  const [theme, setTheme] = useState<ThemeMode>(getSystemTheme)
  const [liveState, setLiveState] = useState<LiveTrackingState>(() =>
    isPreviewMode
      ? createMockLiveState()
      : {
          activeDomain: null,
          sessionStartTimestamp: null,
          lastTickTimestamp: null,
          todayStats: createEmptyTodayRecord(),
        },
  )

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    if (isPreviewMode) return

    const port = chrome.runtime.connect({ name: 'tab-cadence-popup' })
    let cancelled = false

    const hydrate = async () => {
      try {
        const storedTheme = await chrome.storage.local.get('theme')
        if (!cancelled && (storedTheme.theme === 'dark' || storedTheme.theme === 'light')) {
          setTheme(storedTheme.theme)
        }

        const response = (await chrome.runtime.sendMessage({
          type: 'GET_LIVE_STATE',
        })) as LiveTrackingState | undefined

        if (!cancelled && response?.todayStats) {
          setLiveState(response)
          setNow(Date.now())
        }
      } catch {
        // Fallback: read today's snapshot directly from storage (read-only)
        const todayKey = getLocalDateKey()
        const raw = await chrome.storage.local.get(['dailyRecords', 'activeSession'])
        const dailyRecords =
          (raw.dailyRecords as Record<string, DailyRecord> | undefined) ?? {}
        const session = raw.activeSession as ActiveSession | undefined
        if (!cancelled) {
          setLiveState({
            activeDomain: session && !session.isPaused ? session.domain : null,
            sessionStartTimestamp:
              session && !session.isPaused ? session.sessionStartTimestamp : null,
            lastTickTimestamp:
              session && !session.isPaused ? session.lastTickTimestamp : null,
            todayStats: dailyRecords[todayKey] ?? createEmptyTodayRecord(),
          })
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void hydrate()

    const handleStorageChange = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName !== 'local') return

      if (changes.theme?.newValue === 'dark' || changes.theme?.newValue === 'light') {
        setTheme(changes.theme.newValue)
      }

      if (changes.dailyRecords || changes.activeSession) {
        const todayKey = getLocalDateKey()
        setLiveState((prev) => {
          const nextRecords = changes.dailyRecords?.newValue as
            | Record<string, DailyRecord>
            | undefined
          const nextSession = changes.activeSession?.newValue as
            | ActiveSession
            | undefined

          const todayStats = nextRecords
            ? (nextRecords[todayKey] ?? createEmptyTodayRecord())
            : prev.todayStats

          if (nextSession) {
            return {
              activeDomain: nextSession.isPaused ? null : nextSession.domain,
              sessionStartTimestamp: nextSession.isPaused
                ? null
                : nextSession.sessionStartTimestamp,
              lastTickTimestamp: nextSession.isPaused
                ? null
                : nextSession.lastTickTimestamp,
              todayStats,
            }
          }

          return {
            ...prev,
            todayStats,
          }
        })
        setNow(Date.now())
      }
    }

    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => {
      cancelled = true
      chrome.storage.onChanged.removeListener(handleStorageChange)
      port.disconnect()
    }
  }, [isPreviewMode])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light'
      if (!isPreviewMode) {
        void chrome.runtime.sendMessage({ type: 'SET_THEME', theme: next })
      }
      return next
    })
  }, [isPreviewMode])

  const displayTodayStats = useMemo<DailyRecord>(() => {
    const base = liveState.todayStats
    const activeDomain = liveState.activeDomain
    const lastTick = liveState.lastTickTimestamp

    if (!activeDomain || lastTick === null) {
      return base
    }

    const liveDelta = Math.max(0, Math.floor((now - lastTick) / 1000))
    if (liveDelta === 0) {
      return base
    }

    const existing = base.domains[activeDomain] ?? {
      domain: activeDomain,
      seconds: 0,
      visits: 1,
      lastVisited: now,
    }

    return {
      date: base.date,
      totalSeconds: base.totalSeconds + liveDelta,
      domains: {
        ...base.domains,
        [activeDomain]: {
          ...existing,
          seconds: existing.seconds + liveDelta,
        },
      },
    }
  }, [liveState, now])

  const currentSessionSeconds = useMemo(() => {
    if (!liveState.activeDomain || liveState.sessionStartTimestamp === null) {
      return 0
    }
    return Math.max(0, Math.floor((now - liveState.sessionStartTimestamp) / 1000))
  }, [liveState.activeDomain, liveState.sessionStartTimestamp, now])

  return {
    liveState,
    displayTodayStats,
    currentSessionSeconds,
    isPreviewMode,
    isLoading,
    theme,
    toggleTheme,
  }
}
