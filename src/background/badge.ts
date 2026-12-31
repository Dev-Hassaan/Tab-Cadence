/** The one place that decides the toolbar icon, its badge and its hover text. */
import type { ActiveSession, DailyRecord, TrackingSettings } from '../types/tracking'
import { setToolbarIcon } from './icon'
import { extractTrackableDomain, isDomainExcluded } from './storage'
import { getLocalDateKey } from './time'

const TITLE = 'Tab Cadence'
const COLOR = {
  tracking: '#1a73e8',
  overBudget: '#c75f00',
  notTracking: '#5f6368',
  error: '#b3261e',
}

/** At most four characters, rounded down: `<1m`, `12m`, `1h24`, `12h`. */
function badgeTime(seconds: number): string {
  if (seconds < 60) return '<1m'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours === 0) return `${minutes}m`
  if (hours >= 10 || minutes === 0) return `${hours}h`
  return `${hours}h${String(minutes).padStart(2, '0')}`
}

function hoverTime(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)}s`
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return hours === 0 ? `${minutes}m` : `${hours}h ${minutes}m`
}

const isWithin = (domain: string, site: string) => domain === site || domain.endsWith(`.${site}`)

/** Why today counts as over budget for this site, if it does. */
function overBudget(record: DailyRecord, domain: string, settings: TrackingSettings): string | null {
  if (!settings.rewardsEnabled) return null
  const { dailyBudgetMinutes, siteLimits = {} } = settings
  const overSite = Object.entries(siteLimits).some(([site, minutes]) => {
    if (!isWithin(domain, site)) return false
    const seconds = Object.values(record.domains)
      .filter((stats) => isWithin(stats.domain, site))
      .reduce((sum, stats) => sum + stats.seconds, 0)
    return seconds > minutes * 60
  })
  if (overSite) return 'site limit passed'
  if (dailyBudgetMinutes != null && record.totalSeconds > dailyBudgetMinutes * 60) {
    return 'daily budget passed'
  }
  return null
}

/** `'pause'` is drawn into the icon; text goes in Chrome's badge. */
async function show(title: string, mark: { text: string; color: string } | 'pause' | null) {
  const badge = mark === 'pause' ? null : mark
  await setToolbarIcon(mark === 'pause' ? COLOR.notTracking : null)
  if (badge) {
    await chrome.action.setBadgeBackgroundColor({ color: badge.color })
    await chrome.action.setBadgeTextColor({ color: '#ffffff' })
  }
  await chrome.action.setBadgeText({ text: badge?.text ?? '' })
  await chrome.action.setTitle({ title })
}

/** Whether the tab in front is on a site you excluded from tracking. */
async function onExcludedSite(excluded: string[]): Promise<boolean> {
  if (excluded.length === 0) return false
  const { id } = await chrome.windows.getLastFocused({ windowTypes: ['normal'] })
  const [tab] = await chrome.tabs.query({ active: true, windowId: id })
  const domain = extractTrackableDomain(tab?.url)
  return domain !== null && isDomainExcluded(domain, excluded)
}

async function draw(): Promise<void> {
  // Read every time: the worker restarts often and would otherwise forget a failed save.
  const { saveError } = await chrome.storage.session.get('saveError')
  if (saveError) return show(`${TITLE} · your data could not be saved`, { text: '!', color: COLOR.error })

  const stored = await chrome.storage.local.get(['settings', 'activeSession', 'dailyRecords'])
  const settings = stored.settings as TrackingSettings | undefined
  // Your own pause and your excluded sites are marked even with the time turned off.
  if (!settings?.showTimeBadge) {
    if (settings?.isTrackingPaused) return show(`${TITLE} · paused`, 'pause')
    if (await onExcludedSite(settings?.excludedDomains ?? [])) {
      return show(`${TITLE} · this site is not tracked`, 'pause')
    }
    return show(TITLE, null)
  }

  const session = stored.activeSession as ActiveSession | undefined
  if (!session || session.isPaused || !session.domain) {
    return show(`${TITLE} · not tracking`, 'pause')
  }

  const records = stored.dailyRecords as Record<string, DailyRecord> | undefined
  const record = records?.[getLocalDateKey()]
  const seconds = record?.domains[session.domain]?.seconds ?? 0
  const over = record ? overBudget(record, session.domain, settings) : null
  const title = `${session.domain}: ${hoverTime(seconds)}${over ? ` · ${over}` : ''}`
  await show(title, { text: badgeTime(seconds), color: over ? COLOR.overBudget : COLOR.tracking })
}

/** A badge problem must never break tracking or saving, so it is only logged. */
export async function refreshBadge(): Promise<void> {
  try {
    await draw()
  } catch (error) {
    console.warn('Tab Cadence could not update the toolbar badge.', error)
  }
}
