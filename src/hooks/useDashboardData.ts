import { useCallback, useEffect, useMemo, useState } from 'react'
import { createMockDashboardData } from '../data/mockStats'
import type {
  ActiveSession,
  BadgeLog,
  DailyRecord,
  SessionLog,
  ThemeMode,
  ThemePreference,
  TrackingSettings,
} from '../types/tracking'
import { getLocalDateKey } from '../lib/format'
import { liveSecondsSince } from '../lib/liveTime'

const DEFAULT_SETTINGS: TrackingSettings = {
  idleTimeoutSeconds: 60,
  excludedDomains: [],
  isTrackingPaused: false,
  retentionDays: null,
  trackWatching: true,
  trackListening: true,
  dailyBudgetMinutes: null,
  siteLimits: {},
  rewardsEnabled: true,
}

const EMPTY_SESSION: ActiveSession = {
  domain: null,
  tabId: null,
  windowId: null,
  sessionStartTimestamp: null,
  lastTickTimestamp: null,
  isPaused: true,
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

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark'
}

function normalizeDomainInput(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed || /\s/.test(trimmed)) return null
  try {
    const url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    return host || null
  } catch {
    return null
  }
}

export interface UpdateSettingsResult {
  ok: boolean
  settings?: TrackingSettings
  error?: string
}

export interface ImportDataResult {
  ok: boolean
  importedDays?: number
  error?: string
}

export interface SimpleActionResult {
  ok: boolean
  error?: string
}

export interface UseDashboardDataResult {
  dailyRecords: Record<string, DailyRecord>
  rawDailyRecords: Record<string, DailyRecord>
  activeDomain: string | null
  settings: TrackingSettings
  themePreference: ThemePreference
  resolvedTheme: ThemeMode
  isLoading: boolean
  isPreviewMode: boolean
  updateSettings: (partial: Partial<TrackingSettings>) => Promise<UpdateSettingsResult>
  importData: (
    dailyRecords: Record<string, DailyRecord>,
    settings?: Partial<TrackingSettings>,
    sessions?: SessionLog,
    badges?: BadgeLog,
  ) => Promise<ImportDataResult>
  badges: BadgeLog
  saveBadges: (badges: BadgeLog) => Promise<void>
  clearHistory: () => Promise<SimpleActionResult>
  setTheme: (theme: ThemePreference) => Promise<SimpleActionResult>
}

export function useDashboardData(): UseDashboardDataResult {
  const isPreviewMode = !isExtensionRuntime()
  const [initialMock] = useState(() =>
    isPreviewMode ? createMockDashboardData() : null,
  )
  const [now, setNow] = useState(() => Date.now())
  const [isLoading, setIsLoading] = useState(!isPreviewMode)
  const [rawDailyRecords, setRawDailyRecords] = useState<Record<string, DailyRecord>>(
    () => initialMock?.dailyRecords ?? {},
  )
  const [activeSession, setActiveSession] = useState<ActiveSession>(
    () => initialMock?.activeSession ?? EMPTY_SESSION,
  )
  const [settings, setSettings] = useState<TrackingSettings>(
    () => initialMock?.settings ?? DEFAULT_SETTINGS,
  )
  const [themePreference, setThemePreference] = useState<ThemePreference>(
    () => initialMock?.theme ?? 'system',
  )
  const [badges, setBadges] = useState<BadgeLog>({})
  const [systemTheme, setSystemTheme] = useState<ThemeMode>(getSystemTheme)

  const resolvedTheme: ThemeMode =
    themePreference === 'system' ? systemTheme : themePreference

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light')
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.setAttribute('data-theme', resolvedTheme)
  }, [resolvedTheme])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (isPreviewMode) return

    let cancelled = false

    const hydrate = async () => {
      try {
        const raw = await chrome.storage.local.get([
          'dailyRecords',
          'activeSession',
          'theme',
          'settings',
          'badges',
        ])
        if (cancelled) return

        setRawDailyRecords((raw.dailyRecords as Record<string, DailyRecord> | undefined) ?? {})
        setActiveSession((raw.activeSession as ActiveSession | undefined) ?? EMPTY_SESSION)
        setBadges((raw.badges as BadgeLog | undefined) ?? {})
        if (raw.settings && typeof raw.settings === 'object') {
          setSettings({
            ...DEFAULT_SETTINGS,
            ...(raw.settings as Partial<TrackingSettings>),
          })
        }
        if (isThemePreference(raw.theme)) {
          setThemePreference(raw.theme)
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

      if (changes.dailyRecords) {
        setRawDailyRecords(
          (changes.dailyRecords.newValue as Record<string, DailyRecord> | undefined) ?? {},
        )
      }
      if (changes.badges) {
        setBadges((changes.badges.newValue as BadgeLog | undefined) ?? {})
      }
      if (changes.activeSession) {
        setActiveSession(
          (changes.activeSession.newValue as ActiveSession | undefined) ?? EMPTY_SESSION,
        )
      }
      if (changes.settings?.newValue && typeof changes.settings.newValue === 'object') {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...(changes.settings.newValue as Partial<TrackingSettings>),
        })
      }
      if (isThemePreference(changes.theme?.newValue)) {
        setThemePreference(changes.theme.newValue)
      }
      setNow(Date.now())
    }

    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => {
      cancelled = true
      chrome.storage.onChanged.removeListener(handleStorageChange)
    }
  }, [isPreviewMode])

  const dailyRecords = useMemo<Record<string, DailyRecord>>(() => {
    const activeDomain = activeSession.isPaused || settings.isTrackingPaused
      ? null
      : activeSession.domain
    const lastTick = activeSession.lastTickTimestamp

    if (!activeDomain || lastTick === null) {
      return rawDailyRecords
    }

    const liveDelta = liveSecondsSince(lastTick, now)
    if (liveDelta === 0) {
      return rawDailyRecords
    }

    const todayKey = getLocalDateKey(new Date(now))
    const baseToday = rawDailyRecords[todayKey] ?? {
      date: todayKey,
      totalSeconds: 0,
      domains: {},
    }
    const existingDomain = baseToday.domains[activeDomain] ?? {
      domain: activeDomain,
      seconds: 0,
      visits: 1,
      lastVisited: now,
    }

    return {
      ...rawDailyRecords,
      [todayKey]: {
        date: todayKey,
        totalSeconds: baseToday.totalSeconds + liveDelta,
        domains: {
          ...baseToday.domains,
          [activeDomain]: {
            ...existingDomain,
            seconds: existingDomain.seconds + liveDelta,
          },
        },
      },
    }
  }, [rawDailyRecords, activeSession, settings.isTrackingPaused, now])

  const activeDomain =
    activeSession.isPaused || settings.isTrackingPaused ? null : activeSession.domain

  const updateSettings = useCallback(
    async (partial: Partial<TrackingSettings>): Promise<UpdateSettingsResult> => {
      if (isPreviewMode) {
        let updated: TrackingSettings = DEFAULT_SETTINGS
        setSettings((prev) => {
          updated = {
            ...prev,
            ...partial,
            excludedDomains: partial.excludedDomains
              ? Array.from(
                  new Set(
                    partial.excludedDomains
                      .map(normalizeDomainInput)
                      .filter((value): value is string => value !== null),
                  ),
                )
              : prev.excludedDomains,
          }
          return updated
        })
        if (partial.isTrackingPaused !== undefined) {
          setActiveSession((prev) => ({ ...prev, isPaused: Boolean(partial.isTrackingPaused) }))
        }
        return { ok: true, settings: updated }
      }

      const response = (await chrome.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        settings: partial,
      })) as UpdateSettingsResult | undefined

      if (response?.ok && response.settings) {
        setSettings(response.settings)
      }
      return response ?? { ok: false, error: 'No response from background worker.' }
    },
    [isPreviewMode],
  )

  const importData = useCallback(
    async (
      incomingRecords: Record<string, DailyRecord>,
      incomingSettings?: Partial<TrackingSettings>,
      incomingSessions?: SessionLog,
      incomingBadges?: BadgeLog,
    ): Promise<ImportDataResult> => {
      if (isPreviewMode) {
        setRawDailyRecords((prev) => ({ ...prev, ...incomingRecords }))
        if (incomingSettings) {
          setSettings((prev) => ({ ...prev, ...incomingSettings }))
        }
        return { ok: true, importedDays: Object.keys(incomingRecords).length }
      }

      const response = (await chrome.runtime.sendMessage({
        type: 'IMPORT_DATA',
        dailyRecords: incomingRecords,
        settings: incomingSettings,
        sessions: incomingSessions,
        badges: incomingBadges,
      })) as ImportDataResult | undefined

      return response ?? { ok: false, error: 'No response from background worker.' }
    },
    [isPreviewMode],
  )

  const clearHistory = useCallback(async (): Promise<SimpleActionResult> => {
    if (isPreviewMode) {
      setRawDailyRecords({})
      setBadges({})
      setActiveSession(EMPTY_SESSION)
      return { ok: true }
    }

    const response = (await chrome.runtime.sendMessage({
      type: 'CLEAR_HISTORY',
    })) as SimpleActionResult | undefined

    return response ?? { ok: false, error: 'No response from background worker.' }
  }, [isPreviewMode])

  const saveBadges = useCallback(
    async (earned: BadgeLog) => {
      setBadges((prev) => ({ ...earned, ...prev }))
      if (!isPreviewMode) await chrome.runtime.sendMessage({ type: 'SAVE_BADGES', badges: earned })
    },
    [isPreviewMode],
  )

  const setTheme = useCallback(
    async (nextTheme: ThemePreference): Promise<SimpleActionResult> => {
      setThemePreference(nextTheme)
      if (isPreviewMode) {
        return { ok: true }
      }

      const response = (await chrome.runtime.sendMessage({
        type: 'SET_THEME',
        theme: nextTheme,
      })) as SimpleActionResult | undefined

      return response ?? { ok: false, error: 'No response from background worker.' }
    },
    [isPreviewMode],
  )

  return {
    dailyRecords,
    rawDailyRecords,
    activeDomain,
    settings,
    themePreference,
    resolvedTheme,
    isLoading,
    isPreviewMode,
    updateSettings,
    importData,
    clearHistory,
    badges,
    saveBadges,
    setTheme,
  }
}
