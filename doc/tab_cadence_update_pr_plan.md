# Tab Cadence — Dashboard Update Plan

Based on [the gap analysis](./tab_cadence_update_gap_analysis.md). Date: 2026-12-26.

## Decisions and assumptions

- **Decided:** all data stays in `chrome.storage.local`. The 10 MB limit is handled later; Phase 2 only adds a warning.
- **Decided:** no security features in this update.
- **Assumed:** "data saving" means keeping history safe, not measuring internet data used.
- **Assumed, not yet confirmed:** "Watching" and "Listening" tracking are included. The Listening part of Phase 1, step 4, can be dropped without affecting the rest.

## Design direction

Build on the existing dashboard. Do not redesign it.

- **Minimal:** prefer adding to an existing card over adding a new one.
- **Animated:** motion shows what changed; it is not constant decoration.
- **Rewarding:** streaks, rings and badges that make you want to check back.
- **Google style:** Material Design 3.

### Theme rules (from the current code)

Read `tokens.css` and the existing components before adding any UI.

| Item | Rule |
| --- | --- |
| Color | Only tokens from `src/styles/tokens.css`, light and dark. Primary is Google Blue `#1a73e8` |
| Cards | `surface-container-low` with the shared `Card` component; only the main summary card uses `primary-container` |
| Shape | Cards 16px (`--radius-lg`), controls fully rounded |
| Type | Segoe UI / Roboto system fonts, tabular numbers |
| Icons | Material Symbols Rounded |
| Offline | No external fonts, scripts or images |
| Width | Keep the 80px navigation rail, the 1120px content width and the 400px popup |

## Workflow

- **One branch** for the whole plan: `feat/dashboard-improvements`.
- **One commit per phase**, in order. A phase is committed only after its check passes. Fixes found later go in a new commit.
- **One pull request** at the end.

### How each phase is checked

| Phase | Main work | Check before commit |
| --- | --- | --- |
| 1. Accurate tracking | Logic | Test and debug |
| 2. Session log | Logic | Test and debug |
| 3. Theme and motion | Visual | Browser review |
| 4. Streaks and rewards | Both | Test and debug, then browser review |
| 5. Overview additions | Mostly visual | Browser review, plus tests for grouping and averages |
| 6. Activity page | Both | Test and debug, then browser review |
| 7. Categories and focus mode | Both | Test and debug, then browser review |

**Every phase:** follow the theme rules and `AGENT.md`, update `README.md`, pass `npm run lint` and `npm run build`, run all existing tests, and never commit `dist/`.

**Test and debug:** write tests for the new logic, including edge cases (midnight, empty history, old backups). Find the cause of each failure and fix it before committing.

**Browser review:** the agent opens the app itself and uses it: every page, button, menu and hover, in light and dark, at 600px and 1280px, plus the 400px popup, with Reduce Motion on and off. It checks the console, fixes visual mismatches and bugs it finds, and checks again. Each phase adds the sample data needed to show its new screens.

**Real Chrome:** the browser review uses sample data, so it cannot prove real tracking. Before the pull request, load `dist/` in Chrome and confirm tracking, popup, notifications and focus mode.

---

## Phase 1 — Accurate tracking

Files: `src/background/`, `src/types/tracking.ts`.

1. **Tests first.** Add `vitest` with a fake `chrome` object and clock. Write failing tests for the closed-browser gap and the inflated visits.
2. **Gap cap.** If more than 90 seconds (three flush periods) passed since the last tick, do not add that time. Clear the old session on browser startup.
3. **Visits.** Remember the last site and when it ended. Count a new visit only if the site changed or 5 minutes passed.
4. **Watching and Listening.**
   - Watching: the active tab in the focused window is playing sound. Keep counting through idle, stop when the screen locks. Add an on/off setting.
   - Listening: a tab plays sound while it is not the one being watched or used. Store it separately and never add it to active time. With several such tabs, count the time once.
   - React to `audible` changes in `tabs.onUpdated`.
   - Extend import, merge and export (`backup.ts`) so the new fields are not dropped.

**Done when:** tests pass; closing Chrome overnight adds nothing; switching apps 5 times counts 1 visit; a video keeps counting hands-off.

**Check:** Test and debug.

**Commit:** `fix: accurate tracking`

---

## Phase 2 — Session log

Files: `src/background/`, types, `useDashboardData.ts`.

1. Save one entry when a session ends: site, start, end, type (active or listening), end reason.
2. Use one storage key per day (`sessions:YYYY-MM-DD`) so each write stays small. Split sessions at midnight.
3. Include the log in auto-delete, Clear All History, JSON export and import.
4. Show space used in Settings and warn at 80% of the limit. Report failed saves instead of ignoring them.

**Done when:** a day's entries add up to that day's totals; old backups still import.

History before this phase has totals only, so time-of-day views start empty.

**Check:** Test and debug.

**Commit:** `feat: session log`

---

## Phase 3 — Theme, consistency and motion

Files: `src/lib/`, `src/dashboard/`, `src/popup/`, `tokens.css`.

**Consistency**

1. One shared duration and date formatter in `src/lib/`.
2. One card style for popup and dashboard, following the theme rules above.
3. A fixed color per site, derived from its name. Two sites may occasionally share a color.
4. Move the search box into the domain table header. Reset scroll on page change. Add Undo after excluding a site.
5. Label the Today comparison "vs all of yesterday" until Phase 6 adds a same-time one.
6. Round chart axis steps, separate the light heatmap colors, make the heatmap one Tab stop with arrow keys, and correct `README.md`.

**Motion** (with the installed `framer-motion`, no new package)

| Where | Animation | When |
| --- | --- | --- |
| Cards | Fade and rise, one after another | Page open |
| Big numbers | Count up | Page open and period change |
| Bars, donut | Grow and sweep | Period change |
| Heatmap | Wave from left to right | First view |
| Cards and squares | Small lift | Hover and focus |

Keep each under about 400ms. Never replay on the one-second live update. Respect Reduce Motion, including count-ups and chart animations.

**Done when:** light and dark, 600px and 1280px look right, nothing flickers while the timer runs, and Reduce Motion shows everything still.

**Check:** Browser review.

**Commit:** `feat: consistent theme and motion`

---

## Phase 4 — Streaks, goals and rewards

Files: `src/dashboard/`, settings types, `backup.ts`.

Rewards go to **balance**, never to more browsing time.

1. **Daily budget:** the user sets a total, and optionally a limit per site.
2. **Goal ring:** an activity-style ring inside the third summary card, filling as the budget is used and turning red when over.
3. **Streak:** days in a row within budget, with a flame icon and best streak. A day counts only after it ends, and days with no data do not count.
4. **Badges:** a small set, such as First week, 7-day streak, 30-day streak, Quiet weekend, Under budget all week. Locked badges show progress.
5. **Personal records:** lowest day, best week, longest streak.
6. **Celebration:** one short burst when a badge unlocks, shown once, skipped with Reduce Motion.
7. A switch in Settings turns all rewards off.

On screen this adds one slim strip under the summary cards: streak, best, next badge. Badges open in a dialog.

Uses only daily totals, so it works with existing history.

**Done when:** streaks are tested across midnight and missing days, each badge unlocks once, and backups keep goals and badges.

**Check:** Test and debug, then browser review.

**Commit:** `feat: streaks, goals and rewards`

---

## Phase 5 — Small additions to the Overview

No new cards unless stated.

1. Click a bar or heatmap square to see that day in a side panel.
2. Daily average as a dashed line on the bar chart.
3. Up and down arrows with percentages in the domain table (rising and falling sites).
4. Listening time as one line in the total time card.
5. Group subdomains in the table with expandable rows (`tldts`), replacing "Hide noisy subdomains". Totals and donut follow the same grouping.
6. Click a site to see its trend and subdomains in the side panel.
7. Longer periods: 90 days, 1 year, custom range.

**Done when:** group totals equal the sum of their subdomains, and the Overview has no new full-width card except the Phase 4 strip.

**Check:** Browser review, plus tests for grouping and averages.

**Commit:** `feat: overview insights and subdomain grouping`

---

## Phase 6 — Activity page

One new item in the navigation rail. Needs Phase 2.

1. Day timeline and searchable session log. Delete a wrong entry and recalculate that day.
2. Hourly chart and a weekday × hour heatmap.
3. Longest focus stretch, breaks, switches per hour.
4. Same-time comparison with yesterday.
5. CSV export.

Add badges for longest focus stretch and regular breaks once this data exists.

**Done when:** every number can be traced to log entries, and empty history shows a clear message.

**Check:** Test and debug, then browser review.

**Commit:** `feat: activity page`

---

## Phase 7 — Categories and focus mode (optional)

1. Categories (Work, Learning, Social, Entertainment, Other), editable per site.
2. Focus score and category limits, feeding the Phase 4 ring and badges.
3. Limit notifications (new `notifications` permission) and today's time on the toolbar icon.
4. Focus mode: send chosen sites to a "blocked" page, with an off switch.

**Done when:** each limit notifies once per day, and turning Focus mode off restores access at once.

**Check:** Test and debug, then browser review.

**Commit:** `feat: categories and focus mode`

---

## Not in this update

Security features, a different database, cloud sync, leaderboards or accounts, Google Calendar and mobile layout.

## Later ideas (not scheduled)

- **Day dial:** a 24-hour clock on the Activity page where each hour's spoke is stacked by site. Asked for on 2026-12-26 as a later update.
