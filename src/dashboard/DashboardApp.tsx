import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useDashboardData, type UseDashboardDataResult } from '../hooks/useDashboardData'
import { ActivityPage } from './components/activity/ActivityPage'
import { NavigationRail } from './components/NavigationRail'
import { OverviewPage } from './components/OverviewPage'
import { SettingsPage } from './components/SettingsPage'

function DashboardRoutes({ data }: { data: UseDashboardDataResult }) {
  const location = useLocation()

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
          <Route path="/dashboard" element={<OverviewPage data={data} />} />
          <Route path="/activity" element={<ActivityPage data={data} />} />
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
            isPreviewMode={data.isPreviewMode}
            onToggleTheme={handleToggleTheme}
          />
          <main className="flex-1 overflow-x-hidden px-6 py-8 md:px-10">
            <DashboardRoutes data={data} />
          </main>
        </div>
      </HashRouter>
    </MotionConfig>
  )
}
