export interface DomainStats {
  domain: string
  seconds: number
  visits: number
  lastVisited: number
}

export interface DailyRecord {
  date: string
  totalSeconds: number
  domains: Record<string, DomainStats>
}

export interface ActiveSession {
  domain: string | null
  tabId: number | null
  windowId: number | null
  sessionStartTimestamp: number | null
  lastTickTimestamp: number | null
  isPaused: boolean
}

export type ThemeMode = 'light' | 'dark'

export interface StorageSchema {
  dailyRecords: Record<string, DailyRecord>
  activeSession: ActiveSession
  theme?: ThemeMode
}

export interface LiveTrackingState {
  activeDomain: string | null
  sessionStartTimestamp: number | null
  lastTickTimestamp: number | null
  todayStats: DailyRecord
}

export type RuntimeMessage =
  | { type: 'GET_LIVE_STATE' }
  | { type: 'SET_THEME'; theme: ThemeMode }
