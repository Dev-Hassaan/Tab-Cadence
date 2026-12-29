import { MotionConfig } from 'framer-motion'
import { useLiveStats } from '../hooks/useLiveStats'
import { DomainList } from './components/DomainList'
import { Header } from './components/Header'
import { SummaryCard } from './components/SummaryCard'
import { usePopupStreak } from './components/usePopupStreak'
import { TipLayer } from '../components/ui/tooltip'

export function Popup() {
  const {
    liveState,
    displayTodayStats,
    currentSessionSeconds,
    isPreviewMode,
    isLoading,
    theme,
    toggleTheme,
  } = useLiveStats()

  const streak = usePopupStreak(isPreviewMode)

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex max-h-[600px] min-h-[480px] w-full max-w-[var(--chrome-popup-width)] flex-col overflow-hidden bg-[var(--surface)] text-[var(--on-surface)]">
        <Header
          theme={theme}
          isPreviewMode={isPreviewMode}
          onToggleTheme={toggleTheme}
        />

        <main className="flex-1 space-y-3 overflow-x-hidden overflow-y-auto px-4 pb-4">
          {isLoading ? (
            <div className="space-y-3 pt-1">
              <div className="h-[144px] animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-container)]" />
              <div className="h-[260px] animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-container)]" />
            </div>
          ) : (
            <>
              <SummaryCard
                dateKey={displayTodayStats.date}
                totalSeconds={displayTodayStats.totalSeconds}
                activeDomain={liveState.activeDomain}
                currentSessionSeconds={currentSessionSeconds}
                streak={streak}
              />

              <DomainList
                domains={displayTodayStats.domains}
                totalSeconds={displayTodayStats.totalSeconds}
                activeDomain={liveState.activeDomain}
              />
            </>
          )}
        </main>
      </div>
      <TipLayer />
    </MotionConfig>
  )
}
