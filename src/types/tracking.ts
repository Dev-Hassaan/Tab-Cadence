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

export type ThemePreference = 'system' | 'light' | 'dark'
export type ThemeMode = 'light' | 'dark'

export interface TrackingSettings {
  idleTimeoutSeconds: 30 | 60 | 120 | 300
  excludedDomains: string[]
  isTrackingPaused: boolean
  retentionDays: 90 | 365 | null
}

export interface StorageSchema {
  dailyRecords: Record<string, DailyRecord>
  activeSession: ActiveSession
  theme?: ThemePreference
  settings?: TrackingSettings
}

export interface LiveTrackingState {
  activeDomain: string | null
  sessionStartTimestamp: number | null
  lastTickTimestamp: number | null
  todayStats: DailyRecord
}

export type RuntimeMessage =
  | { type: 'GET_LIVE_STATE' }
  | { type: 'SET_THEME'; theme: ThemePreference }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<TrackingSettings> }
  | {
      type: 'IMPORT_DATA'
      dailyRecords: Record<string, DailyRecord>
      settings?: Partial<TrackingSettings>
    }
  | { type: 'CLEAR_HISTORY' }
