# Tab Cadence — Gap Analysis

Date: 2026-12-26

## How this was checked

- Read `AGENT.md`, `README.md`, every file in `doc/`, and the source code. There is no separate proposal file in the repository.
- `npm run lint` and `npm run build` pass (one lint warning in `button.tsx`, one large-bundle warning).
- Viewed the popup, dashboard and settings with `npm run dev`, which uses **sample data**: dark and light, Today and 7 Days, 1280px and 600px wide.
- Ran the built `service-worker.js` against a fake `chrome` object to confirm two tracking bugs.
- Not checked: the loaded extension in real Chrome, the 30 Days view, export/import.

## 1. Accuracy problems (fix first)

More statistics built on wrong numbers would not help.

| Problem | Evidence | Fix |
| --- | --- | --- |
| Time when Chrome was closed (or crashed, or the PC slept without an idle/lock event) is added to the last site | Simulation: 60s browsed, reopened 8 hours later, **28,860s recorded** | Cap the gap: if more than about 2 flush periods passed, drop the gap. Reset the session on startup |
| "Visits" counts every return to Chrome, not every visit | Simulation: one site, 5 app switches, **6 visits** | Count a new visit only when the site changes or after a long break (for example 5 minutes) |
| Watching a video without touching the mouse counts as idle | `chrome.idle.queryState` is the only activity signal | Keep counting while the active tab is playing sound (`tab.audible`), with a setting |
| Storage can fill up | All history is one `chrome.storage.local` value, rewritten every 30s; the default limit is 10 MB and `unlimitedStorage` is not requested | **Deferred** (see Storage decision below) |

## 2. UI consistency problems

- **Today** changes the summary cards and donut, but the bar chart still shows 7 days and its total.
- "vs yesterday" compares part of today with all of yesterday. Compare up to the same time of day.
- The search box sits in the page header but only filters the table.
- **Hide noisy subdomains** removes table rows, but totals, donut and cards still include them.
- A site's color depends on its rank, so it changes between Today, 7 Days and the popup.
- Durations are written differently (`02:35:00`, `57m 0s`, `57m`, `2h 35m`); the formatting code is repeated in several files.
- Cards use different corner sizes and borders between popup and dashboard, and between dashboard cards.
- Bar chart axis steps are odd (1.4h, 2.8h, 4.2h, 5.6h).
- In light mode, heatmap "none" and "low" are nearly the same color.
- Changing page keeps the old scroll position, so Settings can open halfway down.
- Excluding a site is one click with no undo.
- The heatmap adds 365 keyboard tab stops before the domain table.
- `README.md` still describes a 12-week heatmap and 90 days of sample data; the app shows 12 months and generates 420 days.

## 3. Missing features

### Subdomains
Every hostname is a separate site. Group by main domain (`google.com` > `docs`, `accounts`, `mail`) with expandable rows and a "group / separate" switch. This replaces the fixed "noisy" prefix list. A package such as `tldts` handles endings like `.co.uk` correctly.

### Logs
Only daily totals are saved, so the app cannot say *when* something happened. Save one entry per session: site, start, end, and why it ended (switched, idle, closed). This unlocks:

- A day timeline and a searchable log with date filter
- Time by hour, and a weekday × hour heatmap
- Longest focus stretch, average session, switches per hour
- Editing or deleting a wrong entry

History cannot be rebuilt later, so start recording early. Store domains only, never full addresses or page titles.

### Analysis
- Categories (Work, Learning, Social, Entertainment), editable by the user
- A focus score based on those categories
- A detail page per site: trend, usual hours, average session
- Week and month comparisons, biggest rises and falls
- Custom date range
- Short plain-language insights ("Most active on Thursdays")

### Goals and alerts
- Daily limit per site or category, with a notification (needs the `notifications` permission)
- Focus mode that warns or blocks chosen sites
- Toolbar badge showing today's time
- Weekly summary

### Data
- CSV export next to JSON
- Scheduled backup reminder
- Delete one site's or one date range's history

## Storage decision (2026-12-26)

Stay on `chrome.storage.local`. The storage limit will be dealt with later.

- A session log grows much faster than daily totals. A rough estimate for heavy use (300 sessions a day, about 100 bytes each) reaches the 10 MB limit in under a year.
- Options for later: the `unlimitedStorage` permission, splitting data by month, or IndexedDB for history.

## 4. Proposed order

See [the update plan](./tab_cadence_update_pr_plan.md) for the phases.

## Decisions needed

Open assumptions are listed in the update plan.
