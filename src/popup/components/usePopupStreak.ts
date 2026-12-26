import { useEffect, useState } from 'react'
import { createMockDashboardData } from '../../data/mockStats'
import { getLocalDateKey } from '../../lib/format'
import { computeStreak } from '../../lib/rewards'
import type { DailyRecord, TrackingSettings } from '../../types/tracking'

export interface PopupStreak {
  days: number
  budgetSeconds: number
}

function toStreak(
  records: Record<string, DailyRecord> = {},
  settings?: Partial<TrackingSettings>,
): PopupStreak | null {
  const budget = settings?.dailyBudgetMinutes ?? null
  if (budget === null || settings?.rewardsEnabled === false) return null
  const { current } = computeStreak(
    records,
    { dailyBudgetMinutes: budget, siteLimits: settings?.siteLimits ?? {} },
    getLocalDateKey(),
  )
  return { days: current, budgetSeconds: budget * 60 }
}

/** Read once: a streak only changes when a day ends. */
export function usePopupStreak(isPreviewMode: boolean): PopupStreak | null {
  const [streak, setStreak] = useState<PopupStreak | null>(() => {
    if (!isPreviewMode) return null
    const mock = createMockDashboardData()
    return toStreak(mock.dailyRecords, mock.settings)
  })

  useEffect(() => {
    if (isPreviewMode) return
    void chrome.storage.local.get(['dailyRecords', 'settings']).then((raw) => {
      setStreak(
        toStreak(
          raw.dailyRecords as Record<string, DailyRecord> | undefined,
          raw.settings as Partial<TrackingSettings> | undefined,
        ),
      )
    })
  }, [isPreviewMode])

  return streak
}
