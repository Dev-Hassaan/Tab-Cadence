import type {
  ActiveSession,
  DailyRecord,
  DomainStats,
  LiveTrackingState,
  ThemePreference,
  TrackingSettings,
} from '../types/tracking'

function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function createMockLiveState(): LiveTrackingState {
  const now = Date.now()
  const date = getLocalDateKey(new Date(now))

  const domains = {
    'github.com': {
      domain: 'github.com',
      seconds: 3420,
      visits: 14,
      lastVisited: now,
    },
    'developer.chrome.com': {
      domain: 'developer.chrome.com',
      seconds: 1980,
      visits: 9,
      lastVisited: now - 1000 * 60 * 18,
    },
    'docs.google.com': {
      domain: 'docs.google.com',
      seconds: 1545,
      visits: 6,
      lastVisited: now - 1000 * 60 * 35,
    },
    'stackoverflow.com': {
      domain: 'stackoverflow.com',
      seconds: 1020,
      visits: 11,
      lastVisited: now - 1000 * 60 * 52,
    },
    'figma.com': {
      domain: 'figma.com',
      seconds: 840,
      visits: 4,
      lastVisited: now - 1000 * 60 * 75,
    },
    'youtube.com': {
      domain: 'youtube.com',
      seconds: 495,
      visits: 3,
      lastVisited: now - 1000 * 60 * 110,
    },
  }

  const totalSeconds = Object.values(domains).reduce(
    (sum, item) => sum + item.seconds,
    0,
  )

  return {
    activeDomain: 'github.com',
    sessionStartTimestamp: now - 1000 * 60 * 12,
    lastTickTimestamp: now,
    todayStats: {
      date,
      totalSeconds,
      domains,
    },
  }
}

export interface MockDashboardData {
  dailyRecords: Record<string, DailyRecord>
  activeSession: ActiveSession
  settings: TrackingSettings
  theme: ThemePreference
}

const MOCK_DOMAINS: Array<{ domain: string; weight: number; avgVisitSeconds: number }> = [
  { domain: 'github.com', weight: 0.28, avgVisitSeconds: 260 },
  { domain: 'developer.chrome.com', weight: 0.17, avgVisitSeconds: 220 },
  { domain: 'docs.google.com', weight: 0.15, avgVisitSeconds: 310 },
  { domain: 'stackoverflow.com', weight: 0.11, avgVisitSeconds: 95 },
  { domain: 'figma.com', weight: 0.1, avgVisitSeconds: 240 },
  { domain: 'youtube.com', weight: 0.08, avgVisitSeconds: 180 },
  { domain: 'linear.app', weight: 0.05, avgVisitSeconds: 150 },
  { domain: 'accounts.google.com', weight: 0.03, avgVisitSeconds: 25 },
  { domain: 'auth.github.com', weight: 0.03, avgVisitSeconds: 20 },
]

export function createMockDashboardData(): MockDashboardData {
  const now = Date.now()
  const today = new Date(now)
  today.setHours(12, 0, 0, 0)

  const dailyRecords: Record<string, DailyRecord> = {}

  for (let offset = 419; offset >= 0; offset -= 1) {
    const dayDate = new Date(today)
    dayDate.setDate(today.getDate() - offset)
    const dateKey = getLocalDateKey(dayDate)

    if (offset === 0) {
      const liveToday = createMockLiveState().todayStats
      dailyRecords[dateKey] = liveToday
      continue
    }

    const dayOfWeek = dayDate.getDay()
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
    const seed = ((offset * 37 + dayDate.getDate() * 13) % 100) / 100

    // Leave occasional light/empty days so the heatmap looks realistic.
    if (isWeekend && seed < 0.35) {
      continue
    }

    const baseSeconds = isWeekend ? 1800 + Math.floor(seed * 5400) : 5400 + Math.floor(seed * 14400)
    const domains: Record<string, DomainStats> = {}
    let totalSeconds = 0

    for (let i = 0; i < MOCK_DOMAINS.length; i += 1) {
      const spec = MOCK_DOMAINS[i]
      const variance = 0.65 + (((offset * 19 + i * 29) % 70) / 100)
      if (isWeekend && i >= 6) continue

      const seconds = Math.max(30, Math.floor(baseSeconds * spec.weight * variance))
      const visits = Math.max(1, Math.round(seconds / spec.avgVisitSeconds))
      domains[spec.domain] = {
        domain: spec.domain,
        seconds,
        visits,
        lastVisited: dayDate.getTime() - i * 1000 * 60 * 14,
      }
      totalSeconds += seconds
    }

    dailyRecords[dateKey] = {
      date: dateKey,
      totalSeconds,
      domains,
    }
  }

  return {
    dailyRecords,
    activeSession: {
      domain: 'github.com',
      tabId: 1,
      windowId: 1,
      sessionStartTimestamp: now - 1000 * 60 * 12,
      lastTickTimestamp: now,
      isPaused: false,
    },
    settings: {
      idleTimeoutSeconds: 60,
      excludedDomains: ['localhost'],
      isTrackingPaused: false,
      retentionDays: null,
      trackWatching: true,
      trackListening: true,
    },
    theme: 'system',
  }
}
