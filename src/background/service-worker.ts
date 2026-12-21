import type {
  ActiveSession,
  DailyRecord,
  LiveTrackingState,
  RuntimeMessage,
  StorageSchema,
} from '../types/tracking'

const FLUSH_ALARM_NAME = 'tab-cadence-flush'
const IDLE_THRESHOLD_SECONDS = 60
const POPUP_PORT_NAME = 'tab-cadence-popup'

const EMPTY_SESSION: ActiveSession = {
  domain: null,
  tabId: null,
  windowId: null,
  sessionStartTimestamp: null,
  lastTickTimestamp: null,
  isPaused: true,
}

let operationQueue: Promise<unknown> = Promise.resolve()
let openPopupPorts = 0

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

function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function extractTrackableDomain(rawUrl?: string): string | null {
  if (!rawUrl) return null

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

function ensureDailyRecord(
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

function flushElapsed(
  storage: StorageSchema,
  now: number,
  snapToNow: boolean,
): boolean {
  const session = storage.activeSession
  if (
    !session.domain ||
    session.isPaused ||
    session.lastTickTimestamp === null
  ) {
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

async function readStorage(): Promise<StorageSchema> {
  const raw = await chrome.storage.local.get(['dailyRecords', 'activeSession', 'theme'])
  const dailyRecords =
    (raw.dailyRecords as Record<string, DailyRecord> | undefined) ?? {}
  const activeSession =
    (raw.activeSession as ActiveSession | undefined) ?? { ...EMPTY_SESSION }

  return {
    dailyRecords,
    activeSession,
    theme: raw.theme === 'dark' || raw.theme === 'light' ? raw.theme : undefined,
  }
}

async function writeStorage(storage: StorageSchema): Promise<void> {
  await chrome.storage.local.set({
    dailyRecords: storage.dailyRecords,
    activeSession: storage.activeSession,
  })
}

async function pauseTracking(now: number): Promise<StorageSchema> {
  const storage = await readStorage()
  const hadActive = !storage.activeSession.isPaused || storage.activeSession.domain !== null
  const flushed = flushElapsed(storage, now, true)

  if (hadActive || flushed) {
    storage.activeSession = { ...EMPTY_SESSION }
    await writeStorage(storage)
  }

  return storage
}

async function syncActiveTab(
  now: number,
  allowPopupFocus = false,
): Promise<StorageSchema> {
  const idleState = await chrome.idle.queryState(IDLE_THRESHOLD_SECONDS)
  if (idleState !== 'active') {
    return pauseTracking(now)
  }

  let focusedWindow: chrome.windows.Window | null = null
  try {
    focusedWindow = await chrome.windows.getLastFocused({
      populate: false,
      windowTypes: ['normal'],
    })
  } catch {
    return pauseTracking(now)
  }

  if (
    !focusedWindow ||
    focusedWindow.id === undefined ||
    focusedWindow.id === chrome.windows.WINDOW_ID_NONE
  ) {
    return pauseTracking(now)
  }

  const popupOpen = allowPopupFocus || (await isPopupOpen())
  const windowVisibleWithPopup =
    popupOpen && focusedWindow.state !== 'minimized'

  if (!focusedWindow.focused && !windowVisibleWithPopup) {
    return pauseTracking(now)
  }

  const [activeTab] = await chrome.tabs.query({
    active: true,
    windowId: focusedWindow.id,
  })

  const domain = extractTrackableDomain(activeTab?.url)
  if (!activeTab || activeTab.id === undefined || !domain) {
    return pauseTracking(now)
  }

  const storage = await readStorage()
  const session = storage.activeSession
  const sameDomainActive =
    !session.isPaused && session.domain === domain

  if (sameDomainActive) {
    const flushed = flushElapsed(storage, now, false)
    const targetChanged =
      session.tabId !== activeTab.id || session.windowId !== focusedWindow.id
    session.tabId = activeTab.id
    session.windowId = focusedWindow.id
    if (flushed || targetChanged) {
      await writeStorage(storage)
    }
    return storage
  }

  flushElapsed(storage, now, true)

  const todayKey = getLocalDateKey(new Date(now))
  const todayRecord = ensureDailyRecord(storage.dailyRecords, todayKey)
  if (!todayRecord.domains[domain]) {
    todayRecord.domains[domain] = {
      domain,
      seconds: 0,
      visits: 0,
      lastVisited: now,
    }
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

function buildLiveState(storage: StorageSchema, now: number): LiveTrackingState {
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
  chrome.idle.setDetectionInterval(IDLE_THRESHOLD_SECONDS)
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
  if (state === 'active') {
    void enqueue(() => syncActiveTab(Date.now()))
  } else {
    void enqueue(() => pauseTracking(Date.now()))
  }
})

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === FLUSH_ALARM_NAME) {
    void enqueue(() => syncActiveTab(Date.now()))
  }
})

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  if (!message || typeof message !== 'object') {
    return false
  }

  if (message.type === 'GET_LIVE_STATE') {
    enqueue(async () => {
      const now = Date.now()
      const storage = await syncActiveTab(now, true)
      return buildLiveState(storage, now)
    })
      .then((liveState) => sendResponse(liveState))
      .catch(() => {
        const now = Date.now()
        const todayKey = getLocalDateKey(new Date(now))
        sendResponse({
          activeDomain: null,
          sessionStartTimestamp: null,
          lastTickTimestamp: null,
          todayStats: { date: todayKey, totalSeconds: 0, domains: {} },
        } satisfies LiveTrackingState)
      })
    return true
  }

  if (message.type === 'SET_THEME') {
    const nextTheme = message.theme === 'dark' ? 'dark' : 'light'
    enqueue(async () => {
      await chrome.storage.local.set({ theme: nextTheme })
      return { ok: true }
    })
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false }))
    return true
  }

  return false
})

void ensureFlushAlarm()
