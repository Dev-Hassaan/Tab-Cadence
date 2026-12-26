import type { SessionEntry, SessionLog } from '../types/tracking'

const PREFIX = 'sessions:'

/** Every stored session, by day. Read-only: only the background writes it. */
export async function readSessionLog(): Promise<SessionLog> {
  const all = await chrome.storage.local.get(null)
  return Object.fromEntries(
    Object.entries(all)
      .filter(([key]) => key.startsWith(PREFIX))
      .map(([key, entries]) => [key.slice(PREFIX.length), entries as SessionEntry[]]),
  )
}
