# Tab Cadence

**Tab Cadence** is a local-first, desktop-first **Chrome Extension (Manifest V3)** that tracks active tab, window, and idle time and displays your daily browsing breakdown in a 400px **Material Design 3** popup.

All tracking data stays on your device inside `chrome.storage.local`. No external servers, accounts, or analytics are used.

## Phase 1 Scope

- Tracks active `http://` and `https://` domains automatically.
- Pauses tracking on restricted browser pages (`chrome://`, `edge://`, `about:`, new tab pages), unfocused windows, and idle states.
- Persists browsing totals keyed by **local-timezone `YYYY-MM-DD`** (not UTC).
- Shows a fixed `400px` M3 popup with Light/Dark theme toggle, live-ticking total time, donut chart, and sortable domain breakdown.
- Deferred to Phase 2+: full-page dashboard, settings page, Google Calendar OAuth (`chrome.identity`), and mobile support.

## MV3 Architecture

```text
Browser events (tabs, windows, idle, alarms)
        │
        ▼
src/background/service-worker.ts   ← Sole writer to chrome.storage.local
        │
        ├── Writes dailyRecords, activeSession, and theme
        ├── Runs periodic chrome.alarms flush (no setInterval)
        └── Replies to GET_LIVE_STATE and SET_THEME messages
        │
        ▼ (read-only + chrome.storage.onChanged)
src/hooks/useLiveStats.ts          ← 1s live display timer only while popup is open
        │
        ▼
src/popup/                         ← Fixed 400px Material Design 3 UI
```

## Folder Ownership Map

| Path | Ownership & Purpose |
| --- | --- |
| `manifest.json` | Minimal MV3 manifest (`tabs`, `idle`, `storage`, `alarms`) |
| `vite.config.ts` | Bundles `index.html` popup and standalone `service-worker.js` |
| `index.html` | Popup entry HTML (`#tab-cadence-root`) |
| `AGENT.md` | Concise working rules for AI agents and developers |
| `README.md` | App context, schema, ownership map, setup, and checklist |
| `doc/` | All additional technical notes and phase docs |
| `src/types/tracking.ts` | Shared TypeScript types and message contracts |
| `src/styles/tokens.css` | Chrome-safe M3 Google Blue (`#1A73E8`) light/dark design tokens |
| `src/data/mockStats.ts` | Sample preview data used only outside the Chrome extension runtime |
| `src/background/service-worker.ts` | Event-driven Chrome tracker and sole `chrome.storage.local` writer |
| `src/hooks/useLiveStats.ts` | Read-only storage subscriber with popup-only 1s live tick |
| `src/components/ui/chart.tsx` | `shadcn/ui` Recharts wrapper components |
| `src/popup/main.tsx` | Imports `tokens.css` and mounts `#tab-cadence-root` |
| `src/popup/Popup.tsx` | Fixed 400px M3 shell with overflow containment |
| `src/popup/components/Header.tsx` | Title, Light/Dark toggle, disabled Dashboard button |
| `src/popup/components/SummaryCard.tsx` | Large live-ticking total time (`tabular-nums`) and status |
| `src/popup/components/DomainList.tsx` | Donut chart and sortable M3 domain progress bars |

## `chrome.storage.local` Schema

All daily buckets use local-timezone `YYYY-MM-DD` keys so browsing near midnight counts under the day you actually experienced.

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
  "theme": "light"
}
```

## Runtime Message Contract

- `{ type: "GET_LIVE_STATE" }` → `{ activeDomain, sessionStartTimestamp, lastTickTimestamp, todayStats }`
- `{ type: "SET_THEME", theme: "light" | "dark" }` → `{ ok: true }`

## Build & Load in Chrome

1. Install dependencies:
   ```bash
   npm install
   ```
2. Build the production extension into `dist/`:
   ```bash
   npm run build
   ```
3. Open `chrome://extensions` in Google Chrome.
4. Enable **Developer mode** in the top-right corner.
5. Click **Load unpacked** and select the `dist/` folder.
6. Pin **Tab Cadence** from the puzzle-piece extensions menu to open the 400px popup.

For UI-only preview in a regular browser tab, run `npm run dev`. When no Chrome extension runtime is detected, the popup automatically displays sample data from `src/data/mockStats.ts`.

## Verification Checklist

- [ ] `npm run build` succeeds with zero TypeScript, Tailwind, or bundling errors and outputs `dist/`.
- [ ] Loading `dist/` in `chrome://extensions` shows zero manifest or service-worker errors.
- [ ] Switching tabs, changing URLs, focusing another app, or going idle updates `chrome.storage.local` under today's local `YYYY-MM-DD` key.
- [ ] Terminating the service worker in DevTools (**Inspect views: service worker**), switching tabs, and reopening the popup recovers active tracking state and ticks smoothly without jitter.
