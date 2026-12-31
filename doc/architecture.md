# How Tab Cadence works

Tab Cadence is a Chrome extension built on Manifest V3. A background **service worker** (a script Chrome starts when needed and stops when idle) does the tracking. The popup and dashboard only show what it saved.

## Built with

- React 19, TypeScript and Tailwind CSS v4
- Vite for building, Oxlint for linting, Vitest for tests
- Recharts and shadcn/ui (on Base UI) for charts and controls
- Framer Motion for animation, Material Symbols Rounded for icons
- `@tanstack/react-table` for the site table, `tldts` to find a site's main domain

## The big picture

```text
Browser events (tabs, windows, idle, alarms) and messages from the screens
                              │
                              ▼
          src/background/   service worker: the only writer
                              │
                              ▼
                     chrome.storage.local
                              │  read-only, updates live
                              ▼
          src/popup/  and  src/dashboard/
```

## How time is tracked

- **One at a time.** Events are handled in a queue, so two saves never overlap.
- **A check every 30 seconds.** An alarm (`tab-cadence-flush`) saves progress. No `setInterval` is used.
- **Survives restarts.** The running session is saved, so the worker can carry on after Chrome stops it.
- **No invented time.** A gap over 90 seconds means Chrome was closed or the computer slept, so it isn't counted.
- **Visits.** A new visit means a different site, or coming back after 5 minutes or more.
- **Watching and listening.** A tab playing sound keeps counting while you're idle. Sound from other tabs is recorded separately.
- **Midnight.** Time is split between the two local days.

## The toolbar badge

`src/background/badge.ts` decides what the toolbar shows. The time and save warning use Chrome's badge, which fits about four characters. The pause mark is drawn into the icon by `icon.ts` at 16, 24 and 32px, because as badge text it looked blurry. It is redrawn after every tracking check and failed save, so it can lag by up to 30 seconds. The first match wins:

| State | Badge | Colour |
|---|---|---|
| A save failed (shown even when the setting is off) | `!` | Red `#b3261e` |
| `showTimeBadge` is off (the default), and you paused tracking or are on an excluded site | pause mark | Grey `#5f6368` |
| `showTimeBadge` is off | nothing | |
| No site is being tracked | pause mark | Grey `#5f6368` |
| Over the daily budget or the site's limit | time | Orange `#c75f00` |
| Tracking | time | Blue `#1a73e8` |

The time is today's total for the current site, rounded down: `<1m`, `12m`, `1h24`, then whole hours from `10h`.

## Rules to keep

- Only `src/background/` writes to storage.
- The service worker builds into one file, `dist/service-worker.js`, with no imports. `vite.config.ts` gives it its own entry, so don't share runtime code between it and the screens.

## Folders

| Folder | What's in it |
|---|---|
| `src/background/` | Tracking, saving, import and message handling |
| `src/popup/` | The 400px popup |
| `src/dashboard/` | Overview, Activity, Rewards and Settings pages |
| `src/components/` | Pieces shared by the screens |
| `src/hooks/` | Reading stored data into the screens |
| `src/lib/` | Calculations: totals, periods, streaks, focus |
| `src/data/` | Sample data for `npm run dev` |
| `src/types/` | Shared TypeScript types |
| `src/styles/` | Colour and layout tokens |
| `tests/` | Tests with a fake `chrome` object |
| `public/icons/` | Extension icons |

## Messages to the background

| Message | What it does |
|---|---|
| `GET_LIVE_STATE` | Returns the current site and today's totals |
| `SET_THEME` | Saves system, light or dark |
| `UPDATE_SETTINGS` | Saves changed settings |
| `IMPORT_DATA` | Merges a backup |
| `SAVE_BADGES` | Records newly earned badges |
| `DELETE_SESSION` | Removes one logged session and its time |
| `CLEAR_HISTORY` | Deletes history, the session log and badges |

## Debugging

- After a code change, run `npm run build`, then click **Reload** on the extension in `chrome://extensions`.
- For background logs and stored data, click **Inspect views: service worker** on that page.
- For the popup or dashboard, right-click inside it and choose **Inspect**.
