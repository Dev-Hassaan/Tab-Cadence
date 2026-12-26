import { History } from '@material-symbols-svg/react/rounded/icons/history'
import { BarChart } from '@material-symbols-svg/react/rounded/icons/bar-chart'
import { DarkMode } from '@material-symbols-svg/react/rounded/icons/dark-mode'
import { LightMode } from '@material-symbols-svg/react/rounded/icons/light-mode'
import { Settings } from '@material-symbols-svg/react/rounded/icons/settings'
import { Trophy } from '@material-symbols-svg/react/rounded/icons/trophy'
import { Tip } from '../../components/ui/tooltip'
import { Timelapse } from '@material-symbols-svg/react/rounded/icons/timelapse'
import { NavLink } from 'react-router-dom'
import type { ThemeMode } from '../../types/tracking'

interface NavigationRailProps {
  rewardsEnabled: boolean
  resolvedTheme: ThemeMode
  onToggleTheme: () => void
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', Icon: BarChart },
  { to: '/activity', label: 'Activity', Icon: History },
  { to: '/rewards', label: 'Rewards', Icon: Trophy },
  { to: '/settings', label: 'Settings', Icon: Settings },
] as const

export function NavigationRail({
  resolvedTheme,
  rewardsEnabled,
  onToggleTheme,
}: NavigationRailProps) {
  const isDark = resolvedTheme === 'dark'

  return (
    <aside className="sticky top-0 flex h-screen w-20 shrink-0 flex-col items-center justify-between border-r border-[var(--outline-variant)] bg-[var(--surface-container-low)] py-4">
      <div className="flex w-full flex-col items-center gap-6">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary-container)] text-[var(--on-primary-container)]"
        >
          <Timelapse className="h-6 w-6 fill-current" aria-hidden="true" />
        </div>

        <nav aria-label="Dashboard navigation" className="flex w-full flex-col items-center gap-3">
          {NAV_ITEMS.filter((item) => rewardsEnabled || item.to !== '/rewards').map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className="group flex w-full flex-col items-center gap-1 text-[11px] font-medium outline-none"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={
                      isActive
                        ? 'flex h-8 w-14 items-center justify-center rounded-[var(--radius-full)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)] transition-colors'
                        : 'flex h-8 w-14 items-center justify-center rounded-[var(--radius-full)] text-[var(--on-surface-variant)] transition-colors group-hover:bg-[var(--surface-container-high)] group-hover:text-[var(--on-surface)] group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[var(--primary)]'
                    }
                  >
                    <Icon className="h-5 w-5 fill-current" aria-hidden="true" />
                  </span>
                  <span
                    className={
                      isActive
                        ? 'text-[var(--on-surface)]'
                        : 'text-[var(--on-surface-variant)]'
                    }
                  >
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <Tip content={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[var(--radius-full)] text-[var(--on-surface-variant)] transition-colors hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
      >
        {isDark ? (
          <LightMode className="h-5 w-5 fill-current" aria-hidden="true" />
        ) : (
          <DarkMode className="h-5 w-5 fill-current" aria-hidden="true" />
        )}
      </button>
      </Tip>
    </aside>
  )
}
