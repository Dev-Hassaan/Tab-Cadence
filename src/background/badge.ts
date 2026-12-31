/** The one place that writes the toolbar icon's badge and hover text. */
import type { ActiveSession, DailyRecord, TrackingSettings } from '../types/tracking'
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

async function show(text: string, color: string | null, title: string): Promise<void> {
  if (color) {
    await chrome.action.setBadgeBackgroundColor({ color })
    await chrome.action.setBadgeTextColor({ color: '#ffffff' })
  }
  await chrome.action.setBadgeText({ text })
  await chrome.action.setTitle({ title })
}

async function draw(): Promise<void> {
  // Read every time: the worker restarts often and would otherwise forget a failed save.
  const { saveError } = await chrome.storage.session.get('saveError')
  if (saveError) return show('!', COLOR.error, `${TITLE} · your data could not be saved`)

  const stored = await chrome.storage.local.get(['settings', 'activeSession', 'dailyRecords'])
  const settings = stored.settings as TrackingSettings | undefined
  if (!settings?.showTimeBadge) return show('', null, TITLE)

  const session = stored.activeSession as ActiveSession | undefined
  if (!session || session.isPaused || !session.domain) {
    return show('II', COLOR.notTracking, `${TITLE} · not tracking`)
  }

  const records = stored.dailyRecords as Record<string, DailyRecord> | undefined
  const record = records?.[getLocalDateKey()]
  const seconds = record?.domains[session.domain]?.seconds ?? 0
  const over = record ? overBudget(record, session.domain, settings) : null
  const title = `${session.domain}: ${hoverTime(seconds)}${over ? ` · ${over}` : ''}`
  await show(badgeTime(seconds), over ? COLOR.overBudget : COLOR.tracking, title)
}

/** A badge problem must never break tracking or saving, so it is only logged. */
export async function refreshBadge(): Promise<void> {
  try {
    await draw()
  } catch (error) {
    console.warn('Tab Cadence could not update the toolbar badge.', error)
  }
}
