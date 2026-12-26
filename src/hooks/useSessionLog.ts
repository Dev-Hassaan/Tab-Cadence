import { useCallback, useEffect, useMemo, useState } from 'react'
import { createMockSessions } from '../data/mockSessions'
import { getLocalDateKey } from '../lib/format'
import { readSessionLog } from '../lib/sessionLog'
import type {
  ActiveSession,
  DailyRecord,
  ListeningSession,
  SessionEntry,
  SessionLog,
} from '../types/tracking'

interface OpenSession {
  domain: string | null
  logStart?: number
  logSeconds?: number
}

async function readWithOpenSessions(): Promise<{ log: SessionLog; open: Set<SessionEntry> }> {
  const log = await readSessionLog()
  const raw = await chrome.storage.local.get(['activeSession', 'listeningSession'])
  const open = new Set<SessionEntry>()
  const add = (session: OpenSession | null | undefined, type: SessionEntry['type']) => {
    const { domain, logStart, logSeconds } = session ?? {}
    if (!domain || logStart === undefined || !logSeconds) return
    const entry: SessionEntry = {
      domain,
      start: logStart,
      end: logStart + logSeconds * 1000,
      type,
      reason: 'closed',
    }
    const dateKey = getLocalDateKey(new Date(logStart))
    log[dateKey] = [...(log[dateKey] ?? []), entry]
    open.add(entry)
  }
  add(raw.activeSession as ActiveSession | undefined, 'active')
  add(raw.listeningSession as ListeningSession | null | undefined, 'listening')
  return { log, open }
}

/** The session log including the sessions still running, kept up to date. */
export function useSessionLog(
  isPreviewMode: boolean,
  dailyRecords: Record<string, DailyRecord>,
) {
  const [state, setState] = useState(() => ({
    log: isPreviewMode ? createMockSessions(dailyRecords) : ({} as SessionLog),
    open: new Set<SessionEntry>(),
    isLoading: !isPreviewMode,
  }))

  useEffect(() => {
    if (isPreviewMode) return
    let current = true
    const load = () =>
      void readWithOpenSessions().then((next) => {
        if (current) setState({ ...next, isLoading: false })
      })
    const onChanged = (_changes: unknown, area: string) => {
      if (area === 'local') load()
    }
    load()
    chrome.storage.onChanged.addListener(onChanged)
    return () => {
      current = false
      chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [isPreviewMode])

  const deleteEntry = useCallback(
    async (dateKey: string, entry: SessionEntry): Promise<boolean> => {
      if (isPreviewMode) {
        setState((prev) => ({
          ...prev,
          log: { ...prev.log, [dateKey]: prev.log[dateKey].filter((item) => item !== entry) },
        }))
        return true
      }
      const { domain, start, type } = entry
      const result = await chrome.runtime.sendMessage({
        type: 'DELETE_SESSION',
        dateKey,
        entry: { domain, start, type },
      })
      return Boolean(result?.ok)
    },
    [isPreviewMode],
  )

  return useMemo(() => ({ ...state, deleteEntry }), [state, deleteEntry])
}
