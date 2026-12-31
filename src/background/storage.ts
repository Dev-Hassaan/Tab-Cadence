import type {
  ActiveSession,
  DailyRecord,
  LastVisit,
  ListeningSession,
  SessionEntry,
  SessionLog,
  StorageSchema,
  ThemePreference,
  TrackingSettings,
} from '../types/tracking'
import { getLocalDateKey } from './time'

export const SESSIONS_PREFIX = 'sessions:'

export const DEFAULT_SETTINGS: TrackingSettings = {
  idleTimeoutSeconds: 60,
  excludedDomains: [],
  isTrackingPaused: false,
  retentionDays: null,
  trackWatching: true,
  trackListening: true,
  dailyBudgetMinutes: null,
  siteLimits: {},
  rewardsEnabled: true,
  showTimeBadge: false,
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
  listeningSession: ListeningSession | null
  lastVisit: LastVisit | null
  /** Finished sessions not yet written. */
  pendingLog: SessionEntry[]
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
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

function isMinutes(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 1440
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
    trackWatching: base.trackWatching,
    trackListening: base.trackListening,
    dailyBudgetMinutes: base.dailyBudgetMinutes,
    siteLimits: { ...base.siteLimits },
    rewardsEnabled: base.rewardsEnabled,
    showTimeBadge: base.showTimeBadge,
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

  if (typeof input.trackWatching === 'boolean') {
    next.trackWatching = input.trackWatching
  }

  if (typeof input.trackListening === 'boolean') {
    next.trackListening = input.trackListening
  }

  if (typeof input.showTimeBadge === 'boolean') {
    next.showTimeBadge = input.showTimeBadge
  }

  if (typeof input.rewardsEnabled === 'boolean') {
    next.rewardsEnabled = input.rewardsEnabled
  }

  if (input.dailyBudgetMinutes === null || isMinutes(input.dailyBudgetMinutes)) {
    next.dailyBudgetMinutes = input.dailyBudgetMinutes
  }

  if (isPlainObject(input.siteLimits)) {
    next.siteLimits = {}
    for (const [site, minutes] of Object.entries(input.siteLimits)) {
      const domain = normalizeDomain(site)
      if (domain && isMinutes(minutes)) next.siteLimits[domain] = minutes
    }
  }

  return next
}

/** The oldest day auto-delete keeps. */
export function retentionCutoffKey(retentionDays: number, now = Date.now()): string {
  const cutoff = new Date(now)
  cutoff.setHours(0, 0, 0, 0)
  cutoff.setDate(cutoff.getDate() - retentionDays)
  return getLocalDateKey(cutoff)
}

export function pruneOldRecords(
  dailyRecords: Record<string, DailyRecord>,
  retentionDays: 90 | 365 | null,
  now = Date.now(),
): boolean {
  if (retentionDays === null) return false

  const cutoffKey = retentionCutoffKey(retentionDays, now)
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

export async function readStorage(): Promise<BackgroundStorage> {
  const raw = await chrome.storage.local.get([
    'dailyRecords',
    'activeSession',
    'theme',
    'settings',
    'listeningSession',
    'lastVisit',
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
    listeningSession: (raw.listeningSession as ListeningSession | null | undefined) ?? null,
    lastVisit: (raw.lastVisit as LastVisit | null | undefined) ?? null,
    pendingLog: [],
  }
}

export async function readSessions(dateKeys: string[]): Promise<SessionLog> {
  const keys = dateKeys.map((dateKey) => SESSIONS_PREFIX + dateKey)
  const raw = await chrome.storage.local.get(keys)
  return Object.fromEntries(
    dateKeys.map((dateKey) => [
      dateKey,
      (raw[SESSIONS_PREFIX + dateKey] as SessionEntry[] | undefined) ?? [],
    ]),
  )
}

/** Removes the log for every day `shouldRemove` picks. */
export async function removeSessions(shouldRemove: (dateKey: string) => boolean): Promise<void> {
  const keys = Object.keys(await chrome.storage.local.get(null)).filter(
    (key) => key.startsWith(SESSIONS_PREFIX) && shouldRemove(key.slice(SESSIONS_PREFIX.length)),
  )
  if (keys.length > 0) await chrome.storage.local.remove(keys)
}

// Unknown after a worker restart, so the first good save clears any old warning.
let saveFailed: boolean | null = null

async function reportSave(error: unknown): Promise<void> {
  const failed = error !== null
  if (!failed && saveFailed === false) return
  saveFailed = failed

  if (failed) {
    const message = error instanceof Error ? error.message : String(error)
    await chrome.storage.session.set({ saveError: { message, at: Date.now() } })
    await chrome.action.setBadgeBackgroundColor({ color: '#d93025' })
  } else {
    await chrome.storage.session.remove('saveError')
  }
  await chrome.action.setBadgeText({ text: failed ? '!' : '' })
}

/** The one way to save: a failure (usually a full quota) is shown to the user. */
export async function saveToStorage(payload: Record<string, unknown>): Promise<void> {
  try {
    await chrome.storage.local.set(payload)
  } catch (error) {
    await reportSave(error)
    throw error
  }
  await reportSave(null)
}

export async function writeStorage(
  storage: BackgroundStorage,
  includeSettings = false,
): Promise<void> {
  const payload: Record<string, unknown> = {
    dailyRecords: storage.dailyRecords,
    activeSession: storage.activeSession,
    listeningSession: storage.listeningSession,
    lastVisit: storage.lastVisit,
  }
  if (includeSettings) {
    payload.settings = storage.settings
  }

  if (storage.pendingLog.length > 0) {
    const dateKeys = storage.pendingLog.map((entry) => getLocalDateKey(new Date(entry.start)))
    const log = await readSessions([...new Set(dateKeys)])
    storage.pendingLog.forEach((entry, index) => log[dateKeys[index]].push(entry))
    for (const [dateKey, entries] of Object.entries(log)) {
      payload[SESSIONS_PREFIX + dateKey] = entries
    }
  }

  await saveToStorage(payload)
  storage.pendingLog = []
}
