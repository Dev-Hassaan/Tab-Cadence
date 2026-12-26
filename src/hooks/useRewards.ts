import { useEffect, useMemo, useRef, useState } from 'react'
import { getLocalDateKey } from '../lib/format'
import { computeBadges, computeLogBadges, computeRecords, computeStreak, dayStatus, newlyEarned } from '../lib/rewards'
import type { UseDashboardDataResult } from './useDashboardData'
import type { SessionLog } from '../types/tracking'

/** Streaks, badges and records, plus the badges that unlocked just now. */
export function useRewards(data: UseDashboardDataResult, log: SessionLog) {
  const { rawDailyRecords, settings, badges: unlocked, saveBadges, isLoading } = data
  const todayKey = getLocalDateKey()

  const rewards = useMemo(
    () => ({
      streak: computeStreak(rawDailyRecords, settings, todayKey),
      badges: [
        ...computeBadges(rawDailyRecords, settings, todayKey),
        ...computeLogBadges(log, todayKey),
      ],
      records: computeRecords(rawDailyRecords, todayKey),
    }),
    [rawDailyRecords, settings, log, todayKey],
  )

  const [justUnlocked, setJustUnlocked] = useState<string[]>([])
  const announced = useRef(new Set<string>())

  useEffect(() => {
    if (isLoading || !settings.rewardsEnabled) return
    const fresh = newlyEarned(rewards.badges, unlocked)
    const ids = Object.keys(fresh).filter((id) => !announced.current.has(id))
    if (ids.length === 0) return
    ids.forEach((id) => announced.current.add(id))
    setJustUnlocked(ids)
    void saveBadges(fresh)
  }, [rewards.badges, unlocked, saveBadges, isLoading, settings.rewardsEnabled])

  const statusOf = (dateKey: string) => dayStatus(data.dailyRecords, settings, dateKey, todayKey)

  return { ...rewards, statusOf, unlocked, justUnlocked, todayKey, clearJustUnlocked: setJustUnlocked }
}

export type Rewards = ReturnType<typeof useRewards>
