import type {
  ActiveSession,
  DailyRecord,
  StorageSchema,
  ThemePreference,
  TrackingSettings,
} from '../types/tracking'

export const DEFAULT_SETTINGS: TrackingSettings = {
  idleTimeoutSeconds: 60,
  excludedDomains: [],
  isTrackingPaused: false,
  retentionDays: null,
}

export const EMPTY_SESSION: ActiveSession = {
  domain: null,
  tabId: null,
  windowId: null,
  sessionStartTimestamp: null,
  lastTickTimestamp: null,
  isPaused: true,
}

const VALID_IDLE_TIMEOUTS = new Set<number>([30, 60, 120, 300])
const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/

export interface BackgroundStorage extends StorageSchema {
  settings: TrackingSettings
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function extractTrackableDomain(rawUrl?: string): string | null {
  if (!rawUrl) return null
  if (rawUrl.toLowerCase().startsWith('chrome-extension://')) {
    return null
  }

  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '')
    if (!hostname || hostname === 'newtab' || hostname === 'localhost.invalid') {
      return null
    }
    return hostname
  } catch {
    return null
  }
}

export function normalizeDomain(input: string): string | null {
  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed || /\s/.test(trimmed)) return null

  const candidate = trimmed.includes('://') ? trimmed : `https://${trimmed}`
  return extractTrackableDomain(candidate)
}

export function isDomainExcluded(domain: string, excludedDomains: string[]): boolean {
  const normalized = domain.toLowerCase().replace(/^www\./, '')
  return excludedDomains.some(
    (excluded) => normalized === excluded || normalized.endsWith(`.${excluded}`),
  )
}

export function normalizeThemePreference(value: unknown): ThemePreference | undefined {
  if (value === 'system' || value === 'light' || value === 'dark') {
    return value
  }
  return undefined
}

export function sanitizeSettings(
  input: unknown,
  base: TrackingSettings = DEFAULT_SETTINGS,
): TrackingSettings {
  const next: TrackingSettings = {
    idleTimeoutSeconds: base.idleTimeoutSeconds,
    excludedDomains: [...base.excludedDomains],
    isTrackingPaused: base.isTrackingPaused,
    retentionDays: base.retentionDays,
  }

  if (!isPlainObject(input)) {
    return next
  }

  if (
    typeof input.idleTimeoutSeconds === 'number' &&
    VALID_IDLE_TIMEOUTS.has(input.idleTimeoutSeconds)
  ) {
    next.idleTimeoutSeconds = input.idleTimeoutSeconds as TrackingSettings['idleTimeoutSeconds']
  }

  if (Array.isArray(input.excludedDomains)) {
    const deduped = new Set<string>()
    for (const item of input.excludedDomains) {
      if (typeof item !== 'string') continue
      const normalized = normalizeDomain(item)
      if (normalized) deduped.add(normalized)
    }
    next.excludedDomains = [...deduped]
  }

  if (typeof input.isTrackingPaused === 'boolean') {
    next.isTrackingPaused = input.isTrackingPaused
  }

  if (input.retentionDays === null || input.retentionDays === 90 || input.retentionDays === 365) {
    next.retentionDays = input.retentionDays
  }

  return next
}

export function pruneOldRecords(
  dailyRecords: Record<string, DailyRecord>,
  retentionDays: 90 | 365 | null,
  now = Date.now(),
): boolean {
  if (retentionDays === null) return false

  const cutoff = new Date(now)
  cutoff.setHours(0, 0, 0, 0)
  cutoff.setDate(cutoff.getDate() - retentionDays)
  const cutoffKey = getLocalDateKey(cutoff)

  let pruned = false
  for (const dateKey of Object.keys(dailyRecords)) {
    if (DATE_KEY_RE.test(dateKey) && dateKey < cutoffKey) {
      delete dailyRecords[dateKey]
      pruned = true
    }
  }
  return pruned
}

export function ensureDailyRecord(
  dailyRecords: Record<string, DailyRecord>,
  dateKey: string,
): DailyRecord {
  if (!dailyRecords[dateKey]) {
    dailyRecords[dateKey] = {
      date: dateKey,
      totalSeconds: 0,
      domains: {},
    }
  }
  return dailyRecords[dateKey]
}

function addSecondsToRecord(
  dailyRecords: Record<string, DailyRecord>,
  dateKey: string,
  domain: string,
  seconds: number,
  timestamp: number,
): void {
  if (seconds <= 0) return
  const record = ensureDailyRecord(dailyRecords, dateKey)
  if (!record.domains[domain]) {
    record.domains[domain] = {
      domain,
      seconds: 0,
      visits: 0,
      lastVisited: timestamp,
    }
  }
  record.domains[domain].seconds += seconds
  record.domains[domain].lastVisited = timestamp
  record.totalSeconds += seconds
}

export function flushElapsed(
  storage: BackgroundStorage,
  now: number,
  snapToNow: boolean,
): boolean {
  const session = storage.activeSession
  if (!session.domain || session.isPaused || session.lastTickTimestamp === null) {
    return false
  }

  const elapsedMs = now - session.lastTickTimestamp
  if (elapsedMs < 1000) {
    if (snapToNow) {
      session.lastTickTimestamp = now
      return true
    }
    return false
  }

  const wholeSeconds = Math.floor(elapsedMs / 1000)
  let cursorMs = session.lastTickTimestamp
  let remainingSeconds = wholeSeconds

  while (remainingSeconds > 0) {
    const cursorDate = new Date(cursorMs)
    const dateKey = getLocalDateKey(cursorDate)
    const nextMidnight = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      cursorDate.getDate() + 1,
    ).getTime()
    const secondsUntilMidnight = Math.ceil((nextMidnight - cursorMs) / 1000)
    const chunk = Math.min(remainingSeconds, Math.max(1, secondsUntilMidnight))
    const chunkEndMs = cursorMs + chunk * 1000

    addSecondsToRecord(
      storage.dailyRecords,
      dateKey,
      session.domain,
      chunk,
      Math.min(chunkEndMs, now),
    )

    cursorMs = chunkEndMs
    remainingSeconds -= chunk
  }

  session.lastTickTimestamp = snapToNow
    ? now
    : session.lastTickTimestamp + wholeSeconds * 1000

  return true
}

export async function readStorage(): Promise<BackgroundStorage> {
  const raw = await chrome.storage.local.get([
    'dailyRecords',
    'activeSession',
    'theme',
    'settings',
  ])
  const dailyRecords =
    (raw.dailyRecords as Record<string, DailyRecord> | undefined) ?? {}
  const activeSession =
    (raw.activeSession as ActiveSession | undefined) ?? { ...EMPTY_SESSION }

  return {
    dailyRecords,
    activeSession,
    theme: normalizeThemePreference(raw.theme),
    settings: sanitizeSettings(raw.settings, DEFAULT_SETTINGS),
  }
}

export async function writeStorage(
  storage: BackgroundStorage,
  includeSettings = false,
): Promise<void> {
  const payload: Record<string, unknown> = {
    dailyRecords: storage.dailyRecords,
    activeSession: storage.activeSession,
  }
  if (includeSettings) {
    payload.settings = storage.settings
  }
  await chrome.storage.local.set(payload)
}
