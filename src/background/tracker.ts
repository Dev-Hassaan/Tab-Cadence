import type { EndReason } from '../types/tracking'
import { refreshBadge } from './badge'
import { endActive, endListening, flushActive, flushListening } from './sessions'
import {
  type BackgroundStorage,
  ensureDailyRecord,
  extractTrackableDomain,
  isDomainExcluded,
  pruneOldRecords,
  readStorage,
  removeSessions,
  retentionCutoffKey,
  writeStorage,
} from './storage'
import { getLocalDateKey, NEW_VISIT_AFTER_MS } from './time'

const POPUP_PORT_NAME = 'tab-cadence-popup'

let operationQueue: Promise<unknown> = Promise.resolve()
let openPopupPorts = 0
let lastPruneDateKey: string | null = null

export function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = operationQueue.then(task, task)
  operationQueue = next.catch(() => {})
  return next
}

export function watchPopup(): void {
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== POPUP_PORT_NAME) return
    openPopupPorts += 1
    port.onDisconnect.addListener(() => {
      openPopupPorts = Math.max(0, openPopupPorts - 1)
      enqueue(() => syncTracking(Date.now())).catch(() => {})
    })
  })
}

async function isPopupOpen(): Promise<boolean> {
  if (openPopupPorts > 0) return true
  if (typeof chrome.runtime.getContexts === 'function') {
    try {
      const contexts = await chrome.runtime.getContexts({ contextTypes: ['POPUP'] })
      return contexts.length > 0
    } catch {
      return false
    }
  }
  return false
}

export async function applyRetention(storage: BackgroundStorage, now: number): Promise<boolean> {
  lastPruneDateKey = getLocalDateKey(new Date(now))
  const { retentionDays } = storage.settings
  if (retentionDays === null) return false

  const cutoffKey = retentionCutoffKey(retentionDays, now)
  await removeSessions((dateKey) => dateKey < cutoffKey)
  return pruneOldRecords(storage.dailyRecords, retentionDays, now)
}

async function maybePruneOnRollover(storage: BackgroundStorage, now: number): Promise<boolean> {
  if (lastPruneDateKey === getLocalDateKey(new Date(now))) return false
  return applyRetention(storage, now)
}

function isPlayingSound(tab: chrome.tabs.Tab): boolean {
  return Boolean(tab.audible) && !tab.mutedInfo?.muted
}

function trackableDomain(tab: chrome.tabs.Tab, storage: BackgroundStorage): string | null {
  const domain = extractTrackableDomain(tab.url)
  return domain && !isDomainExcluded(domain, storage.settings.excludedDomains) ? domain : null
}

interface Target {
  tabId: number
  windowId: number
  domain: string
}

/** The tab the user is using or watching right now, if any. */
async function findActiveTarget(
  storage: BackgroundStorage,
  idleState: string,
  allowPopupFocus: boolean,
): Promise<Target | EndReason> {
  if (storage.settings.isTrackingPaused) return 'paused'
  if (idleState === 'locked') return 'locked'
  const isIdle = idleState !== 'active'
  if (isIdle && !storage.settings.trackWatching) return 'idle'

  let focusedWindow: chrome.windows.Window
  try {
    focusedWindow = await chrome.windows.getLastFocused({
      populate: false,
      windowTypes: ['normal'],
    })
  } catch {
    return 'unfocused'
  }

  const windowId = focusedWindow?.id
  if (windowId === undefined || windowId === chrome.windows.WINDOW_ID_NONE) return 'unfocused'

  const popupOpen = allowPopupFocus || (await isPopupOpen())
  const visibleBehindPopup = popupOpen && focusedWindow.state !== 'minimized'
  if (!focusedWindow.focused && !visibleBehindPopup) return 'unfocused'

  const [tab] = await chrome.tabs.query({ active: true, windowId })
  if (!tab || tab.id === undefined) return 'left'
  // Watching: without mouse or keyboard input, only a tab playing sound still counts.
  if (isIdle && !isPlayingSound(tab)) return 'idle'

  const domain = trackableDomain(tab, storage)
  return domain ? { tabId: tab.id, windowId, domain } : 'left'
}

/** A tab playing sound that is not the one being used. Several of them count once. */
async function findListeningTarget(
  storage: BackgroundStorage,
  idleState: string,
  activeTabId: number | null,
): Promise<{ tabId: number; domain: string } | null> {
  const { isTrackingPaused, trackListening } = storage.settings
  if (isTrackingPaused || !trackListening || idleState === 'locked') return null

  const tabs = await chrome.tabs.query({ audible: true })
  const candidates = tabs.flatMap((tab) => {
    if (tab.id === undefined || tab.id === activeTabId || !isPlayingSound(tab)) return []
    const domain = trackableDomain(tab, storage)
    return domain ? [{ tabId: tab.id, domain }] : []
  })

  const current = storage.listeningSession?.domain
  return candidates.find((item) => item.domain === current) ?? candidates[0] ?? null
}

function applyActive(storage: BackgroundStorage, next: Target | EndReason, now: number): boolean {
  const target = typeof next === 'string' ? null : next
  const session = storage.activeSession

  if (target && !session.isPaused && session.domain === target.domain) {
    let changed = flushActive(storage, now, false)
    // A long gap ends the session, so fall through and start a fresh one.
    if (!storage.activeSession.isPaused) {
      changed ||= session.tabId !== target.tabId || session.windowId !== target.windowId
      session.tabId = target.tabId
      session.windowId = target.windowId
      return changed
    }
  }

  const hadSession = !storage.activeSession.isPaused || storage.activeSession.domain !== null
  flushActive(storage, now, true)
  endActive(storage, typeof next === 'string' ? next : 'switched')
  if (!target) return hadSession

  const { domain, tabId, windowId } = target
  const record = ensureDailyRecord(storage.dailyRecords, getLocalDateKey(new Date(now)))
  record.domains[domain] ??= { domain, seconds: 0, visits: 0, lastVisited: now }
  const stats = record.domains[domain]
  const last = storage.lastVisit
  if (stats.visits === 0 || last?.domain !== domain || now - last.endedAt >= NEW_VISIT_AFTER_MS) {
    stats.visits += 1
  }
  stats.lastVisited = now

  storage.activeSession = {
    domain,
    tabId,
    windowId,
    sessionStartTimestamp: now,
    lastTickTimestamp: now,
    isPaused: false,
  }
  return true
}

function applyListening(
  storage: BackgroundStorage,
  target: { tabId: number; domain: string } | null,
  idleState: string,
  now: number,
): boolean {
  if (target && storage.listeningSession?.domain === target.domain) {
    const changed = flushListening(storage, now, false)
    if (storage.listeningSession) {
      storage.listeningSession.tabId = target.tabId
      return changed
    }
  }

  const hadSession = storage.listeningSession !== null
  flushListening(storage, now, true)
  const locked = idleState === 'locked'
  endListening(
    storage,
    storage.settings.isTrackingPaused ? 'paused' : locked ? 'locked' : target ? 'switched' : 'stopped',
  )
  if (!target) return hadSession

  storage.listeningSession = {
    domain: target.domain,
    tabId: target.tabId,
    sessionStartTimestamp: now,
    lastTickTimestamp: now,
  }
  return true
}

/** Brings stored time up to date with what the browser is doing right now. */
export async function syncTracking(
  now: number,
  allowPopupFocus = false,
  existingStorage?: BackgroundStorage,
): Promise<BackgroundStorage> {
  const storage = existingStorage ?? (await readStorage())
  const pruned = await maybePruneOnRollover(storage, now)

  const idleState = await chrome.idle.queryState(storage.settings.idleTimeoutSeconds)
  const active = await findActiveTarget(storage, idleState, allowPopupFocus)
  const activeTabId = typeof active === 'string' ? null : active.tabId
  const listening = await findListeningTarget(storage, idleState, activeTabId)

  const activeChanged = applyActive(storage, active, now)
  const listeningChanged = applyListening(storage, listening, idleState, now)

  if (activeChanged || listeningChanged || pruned || storage.pendingLog.length > 0) {
    await writeStorage(storage)
  }
  await refreshBadge()
  return storage
}

/** A new browser run: whatever was open last time ended when Chrome closed. */
export async function startFresh(now: number): Promise<void> {
  const storage = await readStorage()
  endActive(storage, 'closed')
  endListening(storage, 'closed')
  await writeStorage(storage)
  await syncTracking(now, false, storage)
}
