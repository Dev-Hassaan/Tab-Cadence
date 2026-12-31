import type { LiveTrackingState, RuntimeMessage } from '../types/tracking'
import { mergeImportedRecords, validateImportDailyRecords } from './backup'
import {
  type BackgroundStorage,
  EMPTY_SESSION,
  ensureDailyRecord,
  isPlainObject,
  normalizeThemePreference,
  readStorage,
  removeSessions,
  saveToStorage,
  sanitizeSettings,
  writeStorage,
} from './storage'
import { getLocalDateKey } from './time'
import { mergeBadges } from './goals'
import { deleteSession } from './deleteSession'
import { mergeSessions, validateImportSessions } from './backupSessions'
import { applyRetention, enqueue, startFresh, syncTracking, watchPopup } from './tracker'

const FLUSH_ALARM_NAME = 'tab-cadence-flush'

function buildLiveState(storage: BackgroundStorage, now: number): LiveTrackingState {
  const todayKey = getLocalDateKey(new Date(now))
  const todayStats = ensureDailyRecord(storage.dailyRecords, todayKey)
  const session = storage.activeSession
  return {
    activeDomain: session.isPaused ? null : session.domain,
    sessionStartTimestamp: session.isPaused ? null : session.sessionStartTimestamp,
    lastTickTimestamp: session.isPaused ? null : session.lastTickTimestamp,
    todayStats,
  }
}

async function ensureFlushAlarm(): Promise<void> {
  const storage = await readStorage()
  chrome.idle.setDetectionInterval(storage.settings.idleTimeoutSeconds)
  const existing = await chrome.alarms.get(FLUSH_ALARM_NAME)
  if (!existing) {
    await chrome.alarms.create(FLUSH_ALARM_NAME, { periodInMinutes: 0.5 })
  }
}

function syncSoon(): void {
  // A failed save is already reported by the writer, so there is nothing more to do here.
  enqueue(() => syncTracking(Date.now())).catch(() => {})
}

chrome.runtime.onInstalled.addListener(() => {
  void ensureFlushAlarm()
  syncSoon()
})

chrome.runtime.onStartup.addListener(() => {
  void ensureFlushAlarm()
  enqueue(() => startFresh(Date.now())).catch(() => {})
})

chrome.tabs.onActivated.addListener(syncSoon)
chrome.tabs.onRemoved.addListener(syncSoon)
chrome.windows.onFocusChanged.addListener(syncSoon)
chrome.idle.onStateChanged.addListener(syncSoon)

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  const soundChanged = changeInfo.audible !== undefined || changeInfo.mutedInfo !== undefined
  const pageChanged = changeInfo.url || changeInfo.status === 'complete'
  // Sound can start or stop in any tab; page loads only matter on the tab in view.
  if (soundChanged || (pageChanged && (tab.active || tab.audible))) syncSoon()
})

watchPopup()

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === FLUSH_ALARM_NAME) syncSoon()
})

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  if (!isPlainObject(message)) return false

  if (message.type === 'GET_LIVE_STATE') {
    enqueue(async () => {
      const now = Date.now()
      const storage = await syncTracking(now, true)
      return buildLiveState(storage, now)
    })
      .then((liveState) => sendResponse(liveState))
      .catch(() => {
        sendResponse({
          activeDomain: null,
          sessionStartTimestamp: null,
          lastTickTimestamp: null,
          todayStats: { date: getLocalDateKey(), totalSeconds: 0, domains: {} },
        } satisfies LiveTrackingState)
      })
    return true
  }

  if (message.type === 'SET_THEME') {
    const nextTheme = normalizeThemePreference(message.theme)
    if (!nextTheme) {
      sendResponse({ ok: false, error: 'Invalid theme preference.' })
      return false
    }
    enqueue(async () => {
      await saveToStorage({ theme: nextTheme })
      return { ok: true, theme: nextTheme }
    })
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false }))
    return true
  }

  if (message.type === 'UPDATE_SETTINGS') {
    if (!isPlainObject(message.settings)) {
      sendResponse({ ok: false, error: 'Invalid settings update.' })
      return false
    }
    enqueue(async () => {
      const now = Date.now()
      const storage = await readStorage()
      const prev = storage.settings
      const next = sanitizeSettings(message.settings, prev)
      storage.settings = next

      if (next.idleTimeoutSeconds !== prev.idleTimeoutSeconds) {
        chrome.idle.setDetectionInterval(next.idleTimeoutSeconds)
      }
      if (next.retentionDays !== null && next.retentionDays !== prev.retentionDays) {
        await applyRetention(storage, now)
      }

      await writeStorage(storage, true)
      await syncTracking(now, false, storage)

      return { ok: true, settings: next }
    })
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false, error: 'Failed to update settings.' }))
    return true
  }

  if (message.type === 'IMPORT_DATA') {
    enqueue(async () => {
      const validation = validateImportDailyRecords(message.dailyRecords)
      if (!validation.ok) return validation
      const log = validateImportSessions(message.sessions)
      if (!log.ok) return log

      const storage = await readStorage()
      const prevIdle = storage.settings.idleTimeoutSeconds
      mergeImportedRecords(storage.dailyRecords, validation.records)

      let settingsUpdated = false
      if (isPlainObject(message.settings)) {
        storage.settings = sanitizeSettings(message.settings, storage.settings)
        settingsUpdated = true
        if (storage.settings.idleTimeoutSeconds !== prevIdle) {
          chrome.idle.setDetectionInterval(storage.settings.idleTimeoutSeconds)
        }
      }

      // Sessions go first: they are only additions, and re-importing skips repeats.
      await mergeSessions(log.sessions)
      await writeStorage(storage, settingsUpdated)
      if (message.badges) await mergeBadges(message.badges)
      await syncTracking(Date.now(), false, storage).catch(() => {})
      return { ok: true, importedDays: validation.importedDays }
    })
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false, error: 'Failed to import data.' }))
    return true
  }

  if (message.type === 'SAVE_BADGES') {
    enqueue(async () => ({ ok: true, badges: await mergeBadges(message.badges) }))
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false }))
    return true
  }

  if (message.type === 'DELETE_SESSION') {
    enqueue(async () => ({ ok: await deleteSession(message.dateKey, message.entry) }))
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false }))
    return true
  }

  if (message.type === 'CLEAR_HISTORY') {
    enqueue(async () => {
      await removeSessions(() => true)
      await saveToStorage({
        dailyRecords: {},
        activeSession: { ...EMPTY_SESSION },
        listeningSession: null,
        lastVisit: null,
        badges: {},
      })
      // Restart the current visit now, so the badge does not wait for the next event.
      // The history is already gone, so a failed sync must not report the clear as failed.
      await syncTracking(Date.now()).catch(() => {})
      return { ok: true }
    })
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false, error: 'Failed to clear history.' }))
    return true
  }

  return false
})

void ensureFlushAlarm()
