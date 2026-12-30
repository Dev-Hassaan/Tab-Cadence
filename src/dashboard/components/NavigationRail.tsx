import { History } from '@material-symbols-svg/react/rounded/icons/history'
import { BarChart } from '@material-symbols-svg/react/rounded/icons/bar-chart'
import { DarkMode } from '@material-symbols-svg/react/rounded/icons/dark-mode'
import { LightMode } from '@material-symbols-svg/react/rounded/icons/light-mode'
import { Settings } from '@material-symbols-svg/react/rounded/icons/settings'
import { Trophy } from '@material-symbols-svg/react/rounded/icons/trophy'
import { Tip } from '../../components/ui/tooltip'
import { BrandIcon } from '../../components/BrandIcon'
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

  const themeButton = (extraClass = '') => (
    <Tip content={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-full)] text-[var(--on-surface-variant)] transition-colors hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${extraClass}`}
      >
        {isDark ? (
          <LightMode className="h-5 w-5 fill-current" aria-hidden="true" />
        ) : (
          <DarkMode className="h-5 w-5 fill-current" aria-hidden="true" />
        )}
      </button>
    </Tip>
  )

  return (
    <aside className="fixed right-0 bottom-0 left-0 z-30 flex w-full shrink-0 flex-row items-center justify-around border-t border-[var(--outline-variant)] bg-[var(--surface-container-low)]/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md short:pt-1 short:pb-[max(0.25rem,env(safe-area-inset-bottom))] nav-rail:sticky nav-rail:top-0 nav-rail:right-auto nav-rail:bottom-auto nav-rail:left-auto nav-rail:h-screen nav-rail:w-20 nav-rail:flex-col nav-rail:justify-between nav-rail:border-t-0 nav-rail:border-r nav-rail:px-0 nav-rail:py-4 nav-rail:short:w-16 nav-rail:short:py-2 nav-rail:short:pl-[env(safe-area-inset-left)]">
      <div className="flex w-full flex-row items-center justify-around nav-rail:flex-col nav-rail:justify-start nav-rail:gap-6 nav-rail:short:gap-3">
        <BrandIcon className="hidden h-11 w-11 nav-rail:block nav-rail:short:h-8 nav-rail:short:w-8" />

        <nav
          aria-label="Dashboard navigation"
          className="flex w-full flex-row items-center justify-around gap-1 nav-rail:flex-col nav-rail:gap-3 nav-rail:short:gap-2"
        >
          {NAV_ITEMS.filter((item) => rewardsEnabled || item.to !== '/rewards').map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              aria-label={label}
              className="group flex flex-1 flex-col items-center gap-0.5 text-[11px] font-medium outline-none short:gap-0 nav-rail:w-full nav-rail:flex-none nav-rail:gap-1 nav-rail:short:gap-0"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={
                      isActive
                        ? 'flex h-8 w-12 items-center justify-center rounded-[var(--radius-full)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)] transition-colors sm:w-14 nav-rail:short:h-8 nav-rail:short:w-11'
                        : 'flex h-8 w-12 items-center justify-center rounded-[var(--radius-full)] text-[var(--on-surface-variant)] transition-colors group-hover:bg-[var(--surface-container-high)] group-hover:text-[var(--on-surface)] group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[var(--primary)] sm:w-14 nav-rail:short:h-8 nav-rail:short:w-11'
                    }
                  >
                    <Icon className="h-5 w-5 fill-current" aria-hidden="true" />
                  </span>
                  <span
                    className={
                      isActive
                        ? 'text-[var(--on-surface)] short:hidden'
                        : 'text-[var(--on-surface-variant)] short:hidden'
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

      <div className="hidden nav-rail:block">
        {themeButton('nav-rail:short:h-8 nav-rail:short:w-8')}
      </div>
    </aside>
  )
}
