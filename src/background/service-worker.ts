import type { LiveTrackingState, RuntimeMessage } from '../types/tracking'
import { mergeImportedRecords, validateImportDailyRecords } from './backup'
import {
  type BackgroundStorage,
  EMPTY_SESSION,
  ensureDailyRecord,
  extractTrackableDomain,
  flushElapsed,
  getLocalDateKey,
  isDomainExcluded,
  isPlainObject,
  normalizeThemePreference,
  pruneOldRecords,
  readStorage,
  sanitizeSettings,
  writeStorage,
} from './storage'

const FLUSH_ALARM_NAME = 'tab-cadence-flush'
const POPUP_PORT_NAME = 'tab-cadence-popup'

let operationQueue: Promise<unknown> = Promise.resolve()
let openPopupPorts = 0
let lastPruneDateKey: string | null = null

async function isPopupOpen(): Promise<boolean> {
  if (openPopupPorts > 0) return true
  if (typeof chrome.runtime.getContexts === 'function') {
    try {
      const contexts = await chrome.runtime.getContexts({
        contextTypes: ['POPUP'],
      })
      return contexts.length > 0
    } catch {
      return false
    }
  }
  return false
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = operationQueue.then(task, task)
  operationQueue = next.catch(() => {})
  return next
}

function maybePruneOnRollover(storage: BackgroundStorage, now: number): boolean {
  const todayKey = getLocalDateKey(new Date(now))
  if (lastPruneDateKey === todayKey) return false
  lastPruneDateKey = todayKey
  return pruneOldRecords(storage.dailyRecords, storage.settings.retentionDays, now)
}

async function pauseTracking(
  now: number,
  existingStorage?: BackgroundStorage,
  alreadyDirty = false,
): Promise<BackgroundStorage> {
  const storage = existingStorage ?? (await readStorage())
  const pruned = existingStorage ? alreadyDirty : maybePruneOnRollover(storage, now)
  const hadActive = !storage.activeSession.isPaused || storage.activeSession.domain !== null
  const flushed = flushElapsed(storage, now, true)

  if (hadActive || flushed || pruned) {
    storage.activeSession = { ...EMPTY_SESSION }
    await writeStorage(storage)
  }

  return storage
}

async function syncActiveTab(
  now: number,
  allowPopupFocus = false,
  existingStorage?: BackgroundStorage,
  alreadyDirty = false,
): Promise<BackgroundStorage> {
  const storage = existingStorage ?? (await readStorage())
  const pruned = alreadyDirty || maybePruneOnRollover(storage, now)

  if (storage.settings.isTrackingPaused) {
    return pauseTracking(now, storage, pruned)
  }

  const idleState = await chrome.idle.queryState(storage.settings.idleTimeoutSeconds)
  if (idleState !== 'active') {
    return pauseTracking(now, storage, pruned)
  }

  let focusedWindow: chrome.windows.Window | null = null
  try {
    focusedWindow = await chrome.windows.getLastFocused({
      populate: false,
      windowTypes: ['normal'],
    })
  } catch {
    return pauseTracking(now, storage, pruned)
  }

  if (
    !focusedWindow ||
    focusedWindow.id === undefined ||
    focusedWindow.id === chrome.windows.WINDOW_ID_NONE
  ) {
    return pauseTracking(now, storage, pruned)
  }

  const popupOpen = allowPopupFocus || (await isPopupOpen())
  const windowVisibleWithPopup = popupOpen && focusedWindow.state !== 'minimized'
  if (!focusedWindow.focused && !windowVisibleWithPopup) {
    return pauseTracking(now, storage, pruned)
  }

  const [activeTab] = await chrome.tabs.query({
    active: true,
    windowId: focusedWindow.id,
  })

  const domain = extractTrackableDomain(activeTab?.url)
  if (
    !activeTab ||
    activeTab.id === undefined ||
    !domain ||
    isDomainExcluded(domain, storage.settings.excludedDomains)
  ) {
    return pauseTracking(now, storage, pruned)
  }

  const session = storage.activeSession
  if (!session.isPaused && session.domain === domain) {
    const flushed = flushElapsed(storage, now, false)
    const targetChanged =
      session.tabId !== activeTab.id || session.windowId !== focusedWindow.id
    session.tabId = activeTab.id
    session.windowId = focusedWindow.id
    if (flushed || targetChanged || pruned) {
      await writeStorage(storage)
    }
    return storage
  }

  flushElapsed(storage, now, true)

  const todayKey = getLocalDateKey(new Date(now))
  const todayRecord = ensureDailyRecord(storage.dailyRecords, todayKey)
  if (!todayRecord.domains[domain]) {
    todayRecord.domains[domain] = { domain, seconds: 0, visits: 0, lastVisited: now }
  }
  todayRecord.domains[domain].visits += 1
  todayRecord.domains[domain].lastVisited = now

  storage.activeSession = {
    domain,
    tabId: activeTab.id,
    windowId: focusedWindow.id,
    sessionStartTimestamp: now,
    lastTickTimestamp: now,
    isPaused: false,
  }

  await writeStorage(storage)
  return storage
}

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

chrome.runtime.onInstalled.addListener(() => {
  void ensureFlushAlarm()
  void enqueue(() => syncActiveTab(Date.now()))
})

chrome.runtime.onStartup.addListener(() => {
  void ensureFlushAlarm()
  void enqueue(() => syncActiveTab(Date.now()))
})

chrome.tabs.onActivated.addListener(() => {
  void enqueue(() => syncActiveTab(Date.now()))
})

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (tab.active && (changeInfo.url || changeInfo.status === 'complete')) {
    void enqueue(() => syncActiveTab(Date.now()))
  }
})

chrome.tabs.onRemoved.addListener(() => {
  void enqueue(() => syncActiveTab(Date.now()))
})

chrome.windows.onFocusChanged.addListener(() => {
  void enqueue(() => syncActiveTab(Date.now()))
})

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== POPUP_PORT_NAME) return
  openPopupPorts += 1
  port.onDisconnect.addListener(() => {
    openPopupPorts = Math.max(0, openPopupPorts - 1)
    void enqueue(() => syncActiveTab(Date.now()))
  })
})

chrome.idle.onStateChanged.addListener((state) => {
  void enqueue(() => (state === 'active' ? syncActiveTab(Date.now()) : pauseTracking(Date.now())))
})

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === FLUSH_ALARM_NAME) {
    void enqueue(() => syncActiveTab(Date.now()))
  }
})

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  if (!isPlainObject(message)) return false

  if (message.type === 'GET_LIVE_STATE') {
    enqueue(async () => {
      const now = Date.now()
      const storage = await syncActiveTab(now, true)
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
      await chrome.storage.local.set({ theme: nextTheme })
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
        lastPruneDateKey = getLocalDateKey(new Date(now))
        pruneOldRecords(storage.dailyRecords, next.retentionDays, now)
      }

      await writeStorage(storage, true)

      if (next.isTrackingPaused) {
        await pauseTracking(now, storage, false)
      } else {
        await syncActiveTab(now, false, storage, false)
      }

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

      await writeStorage(storage, settingsUpdated)
      return { ok: true, importedDays: validation.importedDays }
    })
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false, error: 'Failed to import data.' }))
    return true
  }

  if (message.type === 'CLEAR_HISTORY') {
    enqueue(async () => {
      await chrome.storage.local.set({
        dailyRecords: {},
        activeSession: { ...EMPTY_SESSION },
      })
      return { ok: true }
    })
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false, error: 'Failed to clear history.' }))
    return true
  }

  return false
})

void ensureFlushAlarm()
