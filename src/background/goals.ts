import type { BadgeLog } from '../types/tracking'
import { isValidDateKey } from './backup'
import { isPlainObject, saveToStorage } from './storage'

export function sanitizeBadges(raw: unknown): BadgeLog {
  if (!isPlainObject(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).filter(
      (entry): entry is [string, string] =>
        /^[a-z0-9-]{1,40}$/.test(entry[0]) &&
        typeof entry[1] === 'string' &&
        isValidDateKey(entry[1]),
    ),
  )
}

/** A badge is unlocked once: the earliest date stays. */
export async function mergeBadges(incoming: unknown): Promise<BadgeLog> {
  const stored = sanitizeBadges((await chrome.storage.local.get('badges')).badges)
  for (const [id, date] of Object.entries(sanitizeBadges(incoming))) {
    if (!stored[id] || date < stored[id]) stored[id] = date
  }
  await saveToStorage({ badges: stored })
  return stored
}
