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
  /** Sound playing in a tab that was not being used. Never part of totalSeconds. */
  listening?: ListeningStats
}

export interface ListeningStats {
  totalSeconds: number
  domains: Record<string, number>
}

export interface ListeningSession {
  domain: string
  tabId: number
  sessionStartTimestamp: number
  lastTickTimestamp: number
}

/** The last active site and when it ended, used to decide what counts as a new visit. */
export interface LastVisit {
  domain: string
  endedAt: number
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
  /** Keep counting through idle while the tab in view plays sound. */
  trackWatching: boolean
  /** Record sound from tabs that are not in view. */
  trackListening: boolean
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
