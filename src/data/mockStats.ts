import type { LiveTrackingState } from '../types/tracking'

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
