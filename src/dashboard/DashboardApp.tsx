import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { useDashboardData, type UseDashboardDataResult } from '../hooks/useDashboardData'
import { NavigationRail } from './components/NavigationRail'

function OverviewPlaceholder({ data }: { data: UseDashboardDataResult }) {
  const dayCount = Object.keys(data.dailyRecords).length
  return (
    <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--on-surface)]">
            Overview
          </h1>
          <p className="text-sm text-[var(--on-surface-variant)]">
            Your browsing activity stays 100% local in Chrome.
          </p>
        </div>
        {data.isPreviewMode && (
          <span className="rounded-[var(--radius-full)] bg-[var(--secondary-container)] px-3 py-1 text-xs font-medium text-[var(--on-secondary-container)]">
            Preview Data
          </span>
        )}
      </header>
      <Card className="bg-[var(--surface-container-low)]">
        <CardHeader>
          <CardTitle>Dashboard Shell Ready</CardTitle>
          <CardDescription>
            {data.isLoading
              ? 'Loading stored history...'
              : `${dayCount} days loaded${data.activeDomain ? ` · Active: ${data.activeDomain}` : ''}.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-[var(--on-surface-variant)]">
          KPI cards, charts, heatmap, and domain table will plug in during Phase 4.
        </CardContent>
      </Card>
    </section>
  )
}

function SettingsPlaceholder({ data }: { data: UseDashboardDataResult }) {
  return (
    <section className="mx-auto flex w-full max-w-[680px] flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--on-surface)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--on-surface-variant)]">
          Manage tracking preferences, exclusions, appearance, and local backups.
        </p>
      </header>
      <Card className="bg-[var(--surface-container-low)]">
        <CardHeader>
          <CardTitle>Settings Shell Ready</CardTitle>
          <CardDescription>
            Idle timeout: {data.settings.idleTimeoutSeconds}s · Tracking:{' '}
            {data.settings.isTrackingPaused ? 'Paused' : 'Active'} · Excluded:{' '}
            {data.settings.excludedDomains.length}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-[var(--on-surface-variant)]">
          Interactive controls and JSON backup tools will plug in during Phase 5.
        </CardContent>
      </Card>
    </section>
  )
}

function DashboardRoutes({ data }: { data: UseDashboardDataResult }) {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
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
          <Route path="/dashboard" element={<OverviewPlaceholder data={data} />} />
          <Route path="/settings" element={<SettingsPlaceholder data={data} />} />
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
