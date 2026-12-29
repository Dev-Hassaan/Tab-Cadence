import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { TipLayer } from '../components/ui/tooltip'
import { useDashboardData, type UseDashboardDataResult } from '../hooks/useDashboardData'
import { useRewards } from '../hooks/useRewards'
import { useSessionLog } from '../hooks/useSessionLog'
import { ActivityPage } from './components/activity/ActivityPage'
import { NavigationRail } from './components/NavigationRail'
import { OverviewPage } from './components/OverviewPage'
import { RewardsPage } from './components/RewardsPage'
import { SettingsPage } from './components/SettingsPage'

function DashboardRoutes({ data }: { data: UseDashboardDataResult }) {
  const location = useLocation()
  // Kept here so a new badge is saved on the day it is earned, whichever page is open.
  const { log } = useSessionLog(data.isPreviewMode, data.dailyRecords)
  const rewards = useRewards(data, log)

  return (
    <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo(0, 0)}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        className="w-full"
      >
        <Routes location={location}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<OverviewPage data={data} rewards={rewards} />} />
          <Route path="/activity" element={<ActivityPage data={data} />} />
          {data.settings.rewardsEnabled && (
            <Route path="/rewards" element={<RewardsPage data={data} rewards={rewards} />} />
          )}
          <Route path="/settings" element={<SettingsPage data={data} />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

export function DashboardApp() {
  const data = useDashboardData()

  const handleToggleTheme = () => {
    const next = data.resolvedTheme === 'dark' ? 'light' : 'dark'
    void data.setTheme(next)
  }

  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <div className="flex min-h-screen w-full bg-[var(--surface)] text-[var(--on-surface)]">
          <NavigationRail
            resolvedTheme={data.resolvedTheme}
            rewardsEnabled={data.settings.rewardsEnabled}
            onToggleTheme={handleToggleTheme}
          />
          <main className="min-w-0 flex-1 overflow-x-hidden px-4 pt-5 pb-8 sm:px-6 nav-rail:py-8 md:px-10 nav-rail:short:py-3 nav-rail:short:pr-[max(1rem,env(safe-area-inset-right))] nav-bottom:pb-[calc(5.5rem+env(safe-area-inset-bottom))] nav-bottom:short:pb-[calc(3.5rem+env(safe-area-inset-bottom))]">
            <DashboardRoutes data={data} />
          </main>
        </div>
      </HashRouter>
      <TipLayer />
    </MotionConfig>
  )
}
