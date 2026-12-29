# Tab Cadence

**Tab Cadence** is a private, local-first desktop **Chrome Extension (Manifest V3)** that tracks how long you spend on each active website. It gives you a quick **400px Material Design 3 popup** for today's stats and a **full-page Dashboard & Settings tab** for trends, charts, and local backups.

Everything stays on your computer inside Chrome's local storage (`chrome.storage.local`, a private database built into the browser). There are no accounts, no tracking servers, and no external fonts or scripts.

---

## What It Does (For Users)

### Popup (Quick View)
- **Tracks active websites automatically:** Records time spent on `http://` and `https://` tabs and strips `www.` so `www.github.com` and `github.com` count as the same site.
- **Pauses when you step away:** Stops counting when you switch to another app, leave Chrome unfocused, stay idle past your chosen timeout (default **60 seconds**), lock the screen, or open internal browser pages (`chrome://`, `chrome-extension://`, `edge://`, `about:`, and new tab pages). Time while Chrome was closed or the computer slept is never counted.
- **Counts watching:** A video in the tab you are on keeps counting even if you do not touch the mouse.
- **Records listening separately:** Sound from other tabs (music in the background) is stored on its own and never added to active time.
- **Keeps a session log:** Each finished session saves the site name, start, end, and why it ended. Never full addresses or page titles. Auto-delete, Clear All History, and backups all include it.
- **Counts visits fairly:** A new visit means you changed site, or came back after 5 minutes or more. Switching to another app and back does not add one.
- **Splits late-night browsing by local day:** Uses your computer's local date (`YYYY-MM-DD`, not UTC) and splits sessions cleanly across midnight so yesterday and today both stay accurate.
- **Shows today at a glance:** Displays a live-ticking daily timer, an active-site pill with the current session timer, an interactive donut chart (top 5 sites + "Other", with site icons; pointing at a site outside the top 5 highlights "Other"), and a site list you can sort by **Time**, **Visits**, or **Name**.
- **Opens the full dashboard cleanly:** Clicking **Dashboard** in the popup focuses your already-open Dashboard tab instead of opening duplicates.

### Full-Page Dashboard (`#/dashboard`)
- **Timeframe switcher:** **Today**, **7 Days**, **30 Days**, **90 Days**, **1 Year** or a custom date range, each compared with the same number of days before it.
- **Day and site panels:** Click a bar or heatmap square to see that day. Click a site to see its trend and subdomains.
- **Listening time:** Shown as one line in the total time card when there is any.
- **Summary cards (KPIs):** Shows **Total Active Time** (with a comparison tag vs. the previous period), **Top Domain** (with share `%`), and a **Focus Snapshot** (total visits and average time per visit).
- **Daily Activity Bar Chart:** Daily active time for the chosen period (on **Today**, today next to the 6 days before, with today's total), with a dashed line for the daily average. Days with nothing tracked are left out of the average.
- **Top Sites:** A large donut of your top 5 sites plus **Other**, with a list beside it. Larger slices carry the site's icon, and the total stays in the middle. Point at a slice, icon or row to highlight it; on the chart a card by the pointer shows the site's name, time and share. Click a site for its trend.
- **Activity Heatmap:** Shows the last 12 months, last 6 months, or a calendar year, shaded in 4 tones of Google Blue, with date and time readouts on hover or focus. It is one Tab stop; arrow keys move between days.
- **Sortable Domain Table:** Ten sites a page. Search, sort by **Domain**, **Time**, **Visits** or **Avg / Visit**, see rise and fall against the previous period, and exclude any site in one click, with **Undo**. **Group subdomains** (on by default) puts `docs.google.com` under `google.com` with rows you can expand; the donut and top site follow it.
- **Consistent and calm:** Each site keeps the same color everywhere. Cards rise in, numbers count up and charts grow when you open a page or change the period, never on the live timer. **Reduce Motion** turns this off.

### Goals, Streaks & Badges
- **Daily budget and site limits:** Set in Settings. A ring on the third summary card fills as today's budget is used and turns red when over.
- **Streak:** Days in a row within budget, counted once a day has ended. Days with no data are skipped: they neither add to a streak nor break it.
- **Rewards page:** This week day by day, a month calendar of past days, all badges and your personal records.
- **Badges and records:** First week, 7 and 30-day streaks, Quiet weekend, Under budget all week, plus your lowest day, best week and longest streak. A badge earned today is marked **New**; nothing pops up. Badges are worked out from your existing history.
- **Off switch:** Turn **Rewards** off to hide all of it.

### Activity Page
- **One day at a time:** A timeline with a row for each top site, each hour split by site, and a searchable session log with start, end and why each session ended.
- **Focus numbers:** Longest focus stretch (one site, pauses up to 1 minute), average session, breaks (pauses of 5 minutes or more), site switches per active hour, and a comparison with the day before up to the same time.
- **Daily rhythm:** A curve of when you usually browse, for the whole week or one weekday, averaged over the logged days.
- **Fix mistakes:** Delete a wrong session to take its time off that day. Sessions still running cannot be deleted.
- **CSV export:** Every logged session.
- **Two more badges:** Deep focus and Regular breaks.

Only time tracked since the session log was added appears here.

### Settings & Local Backups (`#/settings`)
- **Tracking & Idle:** Turn **Pause All Tracking**, **Count Watching**, and **Track Listening** on/off anytime and pick an **Idle Timeout** (`30s`, `60s`, `2m`, or `5m`). Changes take effect immediately without reloading the extension.
- **Excluded Domains:** Paste any URL or domain name (cleaned automatically to a lowercase hostname without `www.`) to add it to your ignore list. Remove entries anytime using the chip `×` button. Excluding a domain ignores both that site and its subdomains.
- **Appearance:** Choose **System** (follows your computer's light/dark setting), **Light**, or **Dark**.
- **Data & Backup (100% Local):**
  - **Auto-Prune Old Data:** Choose **Keep Forever**, **90 Days**, or **1 Year** to clean up older days automatically on local midnight rollover.
  - **Space Used:** Shows how much of Chrome's 10 MB local storage is used, warns at 80%, and tells you if a save fails (the toolbar icon also shows `!`).
  - **Export JSON:** Downloads a local backup file named `tab-cadence-backup-YYYY-MM-DD.json`.
  - **Import JSON:** Validates a backup file and safely merges your saved history (and optional settings) without double-counting days you already have.
  - **Clear All History:** Asks for confirmation in a dialog before wiping all saved daily records.

---

## Privacy & Chrome Permissions

Tab Cadence asks for only the five minimal permissions declared in `manifest.json`:

| Permission | Why It Is Needed |
| --- | --- |
| `tabs` | Reads the active tab's website address (domain only) so time can be grouped by site, and focuses/opens the `dashboard.html` tab. |
| `idle` | Detects when you have been away past your chosen idle timeout so idle time is not counted. |
| `favicon` | Shows each site's icon from Chrome's local cache. Nothing is downloaded. Chrome lists it as reading the icons of the websites you visit. |
| `storage` | Saves your daily totals, active session, settings, and theme choice locally in `chrome.storage.local`. |
| `alarms` | Wakes the background worker every 30 seconds to save progress reliably without draining resources. |

---

## Quick Start — Load in Chrome

**Prerequisites:** [Node.js](https://nodejs.org/) 18+ and Google Chrome (or another Chromium-based desktop browser).

1. Install dependencies:
   ```bash
   npm install
   ```
2. Build the production extension into `dist/`:
   ```bash
   npm run build
   ```
3. Open `chrome://extensions` in Chrome.
4. Turn on **Developer mode** in the top-right corner.
5. Click **Load unpacked** and select the generated `dist/` folder.
6. Click the puzzle-piece Extensions icon and pin **Tab Cadence** to open the 400px popup, then click **Dashboard** for the full-page view.

> **Windows PowerShell tip:** If `npm` fails with a script execution error (`npm.ps1 cannot be loaded`), run `npm.cmd` instead (for example, `npm.cmd install` and `npm.cmd run build`).

---

## Developer Guide

### Tech Stack

- **UI:** React 19, TypeScript, Tailwind CSS v4
- **Routing & Tables:** `react-router-dom` (`HashRouter` — URL-hash routing that works cleanly inside `chrome-extension://` pages), `@tanstack/react-table` v9, `tldts` (main domain of a hostname)
- **Charts & Components:** Recharts, `shadcn/ui` primitives (built on Base UI)
- **Motion & Icons:** Framer Motion, `@material-symbols-svg/react` (`/rounded` icons only)
- **Build & Tooling:** Vite 8, Oxlint

### Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server for fast preview of `index.html` and `dashboard.html` in a regular browser tab. Outside Chrome, sample data (420 days of history) loads automatically from `src/data/mockStats.ts` with a **Preview** badge. |
| `npm run build` | Type-checks (`tsc -b`) and builds `dist/index.html`, `dist/dashboard.html`, standalone `dist/service-worker.js`, and `dist/manifest.json`. |
| `npm test` | Runs the `vitest` tests in `tests/` against a fake `chrome` object and clock. |
| `npm run lint` | Runs `oxlint` across the project to catch React and TypeScript issues. |
| `npm run preview` | Serves the built `dist/` files locally for a quick static check. |

### MV3 Architecture

```text
Browser events (tabs, windows, idle, alarms) + UI messages
        │
        ▼
src/background/service-worker.ts   ← Sole writer to chrome.storage.local
        │  (with background-only tracker, sessions, storage, time & backup files, inlined into service-worker.js)
        ├── Serialized promise queue (prevents race conditions)
        ├── 30s chrome.alarms flush (no setInterval)
        ├── Configurable idle timeout, pause switch, & domain exclusions
        ├── Local-midnight splitting & optional retention auto-pruning
        ├── JSON import validation & idempotent merging
        └── Replies to GET_LIVE_STATE, SET_THEME, UPDATE_SETTINGS, IMPORT_DATA, CLEAR_HISTORY
        │
        ▼ (read-only + chrome.storage.onChanged)
src/hooks/useLiveStats.ts          ← Popup hook (1s live timer while popup is open)
src/hooks/useDashboardData.ts      ← Dashboard hook (1s live timer + message helpers)
        │
        ├── src/popup/             ← Fixed 400px popup (html.popup-page)
        └── src/dashboard/         ← Full-tab HashRouter app (#/dashboard & #/settings)
```

### Folder Ownership Map

| Path | Ownership & Purpose |
| --- | --- |
| `manifest.json` | Minimal MV3 manifest (`tabs`, `idle`, `storage`, `alarms`) |
| `vite.config.ts` | Builds `index.html`, `dashboard.html`, and standalone `service-worker.js`; copies `manifest.json` to `dist/` |
| `index.html` | Popup entry HTML (`<html class="popup-page">`, `#tab-cadence-root`) |
| `dashboard.html` | Full-page dashboard entry HTML (`#tab-cadence-dashboard-root`) with inline light/dark background CSS to prevent white flash |
| `public/icons/` | Toolbar and extensions page icons (PNG, 16, 32, 48 and 128px), copied to `dist/icons/` |
| `src/assets/` | `brand-icon-*`: artwork for the toolbar PNGs (re-export them after changing it). `brand-mark-*`: the mark without a background, used inside the app |
| `src/components/BrandIcon.tsx` | The app mark in the popup and dashboard, light or dark with the theme |
| `components.json` | `shadcn/ui` configuration pointing at `src/styles/tokens.css` |
| `.oxlintrc.json` | Oxlint rules for React, TypeScript, and Oxc |
| `AGENT.md` | Short working rules for AI agents and contributors |
| `README.md` | User and developer guide, schema, ownership map, and checklist |
| `doc/` | Technical notes, improvement plans, and Phase 1 / Phase 2 PR plans |
| `src/types/tracking.ts` | Shared TypeScript types (`TrackingSettings`, `ThemePreference`, `StorageSchema`, `RuntimeMessage`) |
| `src/styles/tokens.css` | M3 Google Blue (`#1A73E8`) light/dark tokens, popup-scoped `400px` width rule, and `--heatmap-0`..`--heatmap-4` shades |
| `src/lib/activity.ts` | Focus, break, hourly and CSV numbers from the log |
| `src/hooks/useSessionLog.ts` | Session log with running sessions, and deleting |
| `src/data/mockSessions.ts` | Sample log for `npm run dev` |
| `src/dashboard/components/activity/` | Activity page |
| `src/lib/sessionLog.ts` | Read-only loader for the session log |
| `src/hooks/useStorageStatus.ts` | Space used and last save error |
| `src/dashboard/components/StorageUsage.tsx` | Storage bar and save warnings in Settings |
| `src/lib/liveTime.ts` | Seconds to add on screen for a running session |
| `tests/` | `vitest` tests with a fake `chrome` object |
| `src/lib/utils.ts` | `cn` class-name helper used by `shadcn/ui` components |
| `src/data/mockStats.ts` | Sample preview data (`createMockLiveState` & 90-day `createMockDashboardData`) for `npm run dev` |
| `src/background/service-worker.ts` | Chrome event listeners and message router |
| `src/background/tracker.ts` | Decides which tab is being used or heard, and starts and ends sessions |
| `src/background/sessions.ts` | Adds elapsed time to daily totals and drops long gaps |
| `src/background/time.ts` | Local date keys, midnight splitting, and time limits |
| `src/background/backupSessions.ts` | Checks and merges the session log from a backup |
| `src/background/storage.ts` | Background-only defaults, settings sanitization, domain exclusion matching, retention pruning, reads and writes |
| `src/background/backup.ts` | Background-only JSON import validation and idempotent record merging |
| `src/hooks/useLiveStats.ts` | Read-only popup storage subscriber with 1s live tick and theme preference support |
| `src/hooks/useDashboardData.ts` | Read-only dashboard storage subscriber with 1s live tick, system/light/dark theme resolver, and runtime message helpers |
| `src/background/deleteSession.ts` | Removes one log entry and its time |
| `src/background/goals.ts` | Stores unlocked badges, keeping the first date |
| `src/lib/rewards.ts` | Streaks, badges and records from daily totals |
| `src/hooks/useRewards.ts` | Records newly unlocked badges once |
| `src/dashboard/components/RewardsPage.tsx`, `RewardsStrip.tsx` | The Rewards page and its streak card |
| `src/dashboard/components/StreakCalendar.tsx`, `StreakDay.tsx` | Month calendar and the day circles |
| `src/dashboard/components/BadgesCards.tsx` | Badge and record cards |
| `src/dashboard/components/GoalRing.tsx` | Budget ring |
| `src/components/ui/tooltip.tsx`, `src/lib/tipClass.ts` | The one tooltip style used everywhere |
| `src/dashboard/components/GoalsCard.tsx` | Budget, site limits and rewards switch in Settings |
| `src/components/motion/` | `Rise` (card entrance) and `CountUp` (numbers) |
| `src/lib/format.ts` | Shared durations, dates, and chart axis steps |
| `src/components/SiteDonut.tsx`, `src/lib/slices.ts` | The donut shared by the dashboard and the popup |
| `src/popup/components/usePopupStreak.ts` | Streak and budget shown in the popup |
| `src/components/motion/Reveal.tsx` | Smooth show and hide |
| `src/components/SiteIcon.tsx` | Site icon, or its first letter in `npm run dev` |
| `src/lib/siteColor.ts` | One fixed color per site name |
| `src/lib/summary.ts` | Totals per site over a set of days, grouped by main domain (`tldts`) |
| `src/lib/period.ts` | Dates for each timeframe and the period before it |
| `src/lib/heatmap.ts` | Heatmap cells, month labels and range options |
| `src/dashboard/components/DetailPanel.tsx` | Side panel for one day or one site |
| `src/dashboard/components/PeriodPicker.tsx` | Timeframe menu and custom date fields |
| `src/dashboard/components/SubdomainRow.tsx`, `ChangeBadge.tsx` | Table rows for subdomains and rise/fall arrows |
| `src/hooks/useEntranceAnimation.ts` | Lets charts animate once, not on live updates |
| `src/dashboard/components/Snackbar.tsx` | Bottom notice with Undo |
| `src/components/ui/alert-dialog.tsx` | Confirmation dialog primitive (used for Clear All History) |
| `src/components/ui/button.tsx` | Base button primitive |
| `src/components/ui/card.tsx` | Base card primitive |
| `src/components/ui/chart.tsx` | Recharts wrapper (`ChartContainer`, tooltips) |
| `src/components/ui/input.tsx` | Text input primitive (search & excluded domain entry) |
| `src/components/ui/select.tsx` | Dropdown select primitive (uses Material Symbols arrows & check icons) |
| `src/components/ui/skeleton.tsx` | Loading placeholder primitive |
| `src/components/ui/switch.tsx` | Toggle switch primitive (pause tracking & group subdomains) |
| `src/components/ui/table.tsx` | Data table primitive used by `DomainTable.tsx` |
| `src/popup/main.tsx` | Mounts `#tab-cadence-root` with `tokens.css` |
| `src/popup/Popup.tsx` | Fixed 400px M3 shell with overflow containment and reduced-motion support |
| `src/popup/components/Header.tsx` | App title, `Preview` badge outside Chrome, Light/Dark toggle, and Dashboard tab button |
| `src/popup/components/SummaryCard.tsx` | Large live-ticking total time (`tabular-nums`), active-site pill, and session timer |
| `src/popup/components/DomainList.tsx` | Popup donut chart (top 5 sites + "Other") and sortable M3 progress bars |
| `src/dashboard/main.tsx` | Mounts `#tab-cadence-dashboard-root` with `tokens.css` |
| `src/dashboard/DashboardApp.tsx` | `HashRouter` shell (`#/dashboard`, `#/settings`) with reduced-motion route transitions |
| `src/dashboard/components/NavigationRail.tsx` | Left `80px` M3 Navigation Rail (`Overview`, `Settings`, and bottom Light/Dark toggle) |
| `src/dashboard/components/OverviewPage.tsx` | Overview page layout with timeframe selector, search bar, loading skeletons, and empty states |
| `src/dashboard/components/KpiCards.tsx` | 3 tonal M3 summary cards (Total Active Time, Top Domain, Focus Snapshot) |
| `src/dashboard/components/DailyActivityChart.tsx` | 7-day / 30-day Recharts bar chart with rounded Google Blue bars and tooltips |
| `src/dashboard/components/TopSitesDonut.tsx` | Top 5 + "Other" Recharts donut chart with center total and side legend |
| `src/dashboard/components/ActivityHeatmap.tsx` | Tonal Google Blue heatmap with hover, focus, and arrow keys |
| `src/dashboard/components/DomainTable.tsx` | Sortable, searchable `@tanstack/react-table` breakdown with Group subdomains switch and quick Exclude button |
| `src/dashboard/components/domainColumns.tsx`, `TablePager.tsx` | The domain table's columns and its page buttons |
| `src/dashboard/components/SettingsPage.tsx` | Single-column settings layout for Tracking & Idle, Excluded Domains, and Appearance |
| `src/dashboard/components/DataBackupCard.tsx` | Auto-Prune setting, JSON Export/Import with feedback, and Clear All History confirmation dialog |

### `chrome.storage.local` Schema

Daily buckets are keyed by local-timezone `YYYY-MM-DD` strings so browsing near midnight counts under the day you actually experienced. `theme` accepts `"system" | "light" | "dark"` (defaults to your computer's OS preference), and `settings` stores your tracking rules.

```json
{
  "dailyRecords": {
    "2026-12-21": {
      "date": "2026-12-21",
      "totalSeconds": 3600,
      "domains": {
        "github.com": {
          "domain": "github.com",
          "seconds": 2100,
          "visits": 8,
          "lastVisited": 1797864000000
        }
      }
    }
  },
  "activeSession": {
    "domain": "github.com",
    "tabId": 42,
    "windowId": 1,
    "sessionStartTimestamp": 1797863700000,
    "lastTickTimestamp": 1797864000000,
    "isPaused": false
  },
  "theme": "system",
  "settings": {
    "idleTimeoutSeconds": 60,
    "excludedDomains": ["example.com"],
    "isTrackingPaused": false,
    "retentionDays": null,
    "trackWatching": true,
    "trackListening": true,
    "dailyBudgetMinutes": 240,
    "siteLimits": { "youtube.com": 30 },
    "rewardsEnabled": true
  },
  "badges": { "first-week": "2026-12-07" },
  "listeningSession": null,
  "lastVisit": { "domain": "github.com", "endedAt": 1797863700000 },
  "sessions:2026-12-21": [
    { "domain": "github.com", "start": 1797863100000, "end": 1797863700000, "type": "active", "reason": "switched" }
  ]
}
```

### Runtime Message Contract

All UI writes go through messages handled inside the service worker's serialized queue:

- `{ type: "GET_LIVE_STATE" }` → `{ activeDomain, sessionStartTimestamp, lastTickTimestamp, todayStats }`
- `{ type: "SET_THEME", theme: "system" | "light" | "dark" }` → `{ ok: boolean, theme?: ThemePreference, error?: string }`
- `{ type: "UPDATE_SETTINGS", settings: Partial<TrackingSettings> }` → `{ ok: boolean, settings?: TrackingSettings, error?: string }`
- `{ type: "IMPORT_DATA", dailyRecords: Record<string, DailyRecord>, settings?: Partial<TrackingSettings> }` → `{ ok: boolean, importedDays?: number, error?: string }`
- `{ type: "SAVE_BADGES", badges }` → `{ ok: boolean, badges? }`
- `{ type: "DELETE_SESSION", dateKey, entry }` → `{ ok: boolean }`
- `{ type: "CLEAR_HISTORY" }` → `{ ok: boolean, error?: string }`

### Debugging & Reloading Tips

- **After code changes:** Run `npm run build`, then click the **Reload** icon on the Tab Cadence card in `chrome://extensions`.
- **Inspect background tracking:** On `chrome://extensions`, click **Inspect views: service worker** to view background logs, test termination recovery, or inspect `chrome.storage.local`.
- **Inspect popup or dashboard UI:** Right-click inside the popup or the full-page Dashboard tab and choose **Inspect**.

### Verification Checklist

#### Build & Guardrails
- [x] `npm run lint` finishes with **0 errors**.
- [x] `npm run build` succeeds and outputs `dist/index.html`, `dist/dashboard.html`, `dist/service-worker.js`, and `dist/manifest.json`.
- [x] `dist/` is never committed to Git, and `dist/service-worker.js` compiles as a standalone script with zero `import`/`export` statements.
- [x] Zero `lucide-react` imports remain (all icons use `@material-symbols-svg/react/rounded`).
- [x] Only `src/background/` writes to `chrome.storage.local`, with zero `setInterval` in the service worker and zero `localStorage`.

#### Manual Chrome Check (Load Unpacked from `dist/`)
- [ ] Switching tabs, changing URLs, focusing another app, or going idle updates `chrome.storage.local` under today's local `YYYY-MM-DD` key.
- [ ] Terminating the service worker in DevTools and reopening the popup recovers active tracking cleanly.
- [ ] Clicking **Dashboard** in the `400px` popup opens `dashboard.html#/dashboard` in a full browser tab (and clicking again focuses the existing tab).
- [ ] No white flash appears when opening `dashboard.html` in Dark Mode, and both Light/Dark themes match Google Blue tokens without `400px` clipping.
- [ ] Switching between `#/dashboard` and `#/settings` works smoothly and survives page refresh.
- [ ] Timeframe switcher (`Today` to `1 Year` and `Custom`) updates KPIs, Bar Chart, Donut Chart, and Domain Table accurately.
- [ ] Activity Heatmap shows local `YYYY-MM-DD` daily totals with working hover/focus readouts.
- [ ] Domain Table sorting, search filtering, **Group subdomains**, and quick **Exclude** all work.
- [ ] Visiting `chrome-extension://` pages (including the dashboard itself) is never tracked.
- [ ] Changing **Idle Timeout**, toggling **Pause All Tracking**, or adding an **Excluded Domain** takes effect immediately without reloading the extension.
- [ ] Exporting JSON, clearing history (via confirmation dialog), and importing the JSON backup restores all records cleanly.

---

## Roadmap & More Docs

Planned for future milestones:

- Google Calendar OAuth integration (`chrome.identity`).
- Mobile layout support.

See also: [AGENT.md](./AGENT.md) (project working rules), [doc/phase-1-notes.md](./doc/phase-1-notes.md) (Phase 1 technical notes), and [doc/tab_cadence_phase_2_pr_plan.md](./doc/tab_cadence_phase_2_pr_plan.md) (Phase 2 pull request plan).
