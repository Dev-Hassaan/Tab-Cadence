# Tab Cadence

**Tab Cadence** is a private, local-first desktop **Chrome Extension (Manifest V3)** that tracks how long you spend on each active website and shows your daily breakdown in a compact **400px Material Design 3** popup.

Everything stays on your computer inside Chrome's local storage (`chrome.storage.local`). There are no accounts, no tracking servers, and no analytics.

---

## What It Does (For Users)

- **Tracks active websites automatically:** Records time spent on `http://` and `https://` tabs and strips `www.` so `www.github.com` and `github.com` count as the same site.
- **Pauses when you step away:** Stops counting when you switch to another app, leave Chrome unfocused, stay idle for **60 seconds**, or open internal browser pages (`chrome://`, `edge://`, `about:`, and new tab pages).
- **Splits late-night browsing by local day:** Uses your computer's local date (`YYYY-MM-DD`, not UTC) and splits sessions cleanly across midnight so yesterday and today both stay accurate.
- **Shows today at a glance:** Includes a live-ticking daily timer, an active-site pill with the current session timer, an interactive donut chart (top 5 sites + "Other"), and a site list you can sort by **Time**, **Visits**, or **Name**.
- **Supports Light & Dark themes:** Matches your system theme by default and lets you switch anytime with the header toggle.
- **Focused Phase 1 scope:** The **Dashboard** button is intentionally disabled for now and planned for Phase 2+.

---

## Privacy & Chrome Permissions

Tab Cadence asks for only the four minimal permissions declared in `manifest.json`:

| Permission | Why It Is Needed |
| --- | --- |
| `tabs` | Reads the active tab's website address (domain only) so time can be grouped by site. |
| `idle` | Detects when you have been away for 60 seconds so idle time is not counted. |
| `storage` | Saves your daily totals, active session, and theme choice locally in `chrome.storage.local`. |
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
6. Click the puzzle-piece Extensions icon and pin **Tab Cadence** to open the 400px popup anytime.

> **Windows PowerShell tip:** If `npm` fails with a script execution error (`npm.ps1 cannot be loaded`), run `npm.cmd` instead (for example, `npm.cmd install` and `npm.cmd run build`).

---

## Developer Guide

### Tech Stack

- **UI:** React 19, TypeScript, Tailwind CSS v4
- **Build & Tooling:** Vite 8, Oxlint
- **Charts & Components:** Recharts (`shadcn/ui` chart wrapper)
- **Motion & Icons:** Framer Motion, `@material-symbols-svg/react` (`/rounded` icons)

### Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server for fast UI preview in a regular browser tab. When no Chrome extension runtime is detected, it automatically loads sample data from `src/data/mockStats.ts` and shows a **Preview** badge. |
| `npm run build` | Type-checks (`tsc -b`) and builds the extension into `dist/` (popup UI, standalone `dist/service-worker.js`, and `dist/manifest.json`). |
| `npm run lint` | Runs `oxlint` across the project to catch React and TypeScript issues. |
| `npm run preview` | Serves the built `dist/` popup locally for a quick static check. |

### MV3 Architecture

```text
Browser events (tabs, windows, idle, alarms)
        │
        ▼
src/background/service-worker.ts   ← Sole writer to chrome.storage.local
        │
        ├── Serialized promise queue (prevents race conditions)
        ├── 30s chrome.alarms flush (no setInterval)
        ├── 60s idle detection & local-midnight splitting
        ├── Zero runtime imports (builds to standalone service-worker.js)
        └── Replies to GET_LIVE_STATE and SET_THEME messages
        │
        ▼ (read-only + chrome.storage.onChanged)
src/hooks/useLiveStats.ts          ← 1s live display timer only while popup is open
        │
        ▼
src/popup/                         ← Fixed 400px Material Design 3 UI
```

### Folder Ownership Map

| Path | Ownership & Purpose |
| --- | --- |
| `manifest.json` | Minimal MV3 manifest (`tabs`, `idle`, `storage`, `alarms`) |
| `vite.config.ts` | Bundles `index.html` popup and standalone `service-worker.js`, and copies `manifest.json` to `dist/` |
| `index.html` | Popup entry HTML (`#tab-cadence-root`) |
| `components.json` | `shadcn/ui` configuration pointing at `src/styles/tokens.css` |
| `.oxlintrc.json` | Oxlint rules for React, TypeScript, and Oxc |
| `AGENT.md` | Short working rules for AI agents and contributors |
| `README.md` | User and developer guide, schema, ownership map, and checklist |
| `doc/phase-1-notes.md` | Phase 1 technical notes (`doc/` holds all extra guides and phase docs) |
| `src/types/tracking.ts` | Shared TypeScript types and runtime message contracts |
| `src/styles/tokens.css` | Chrome-safe M3 Google Blue (`#1A73E8`) light/dark design tokens |
| `src/lib/utils.ts` | `cn` class-name helper used by `shadcn/ui` components |
| `src/data/mockStats.ts` | Sample preview data used only outside the Chrome extension runtime |
| `src/background/service-worker.ts` | Event-driven Chrome tracker and sole `chrome.storage.local` writer |
| `src/hooks/useLiveStats.ts` | Read-only storage subscriber with a popup-only 1s live tick |
| `src/components/ui/chart.tsx` | `shadcn/ui` Recharts wrapper used by `DomainList.tsx` |
| `src/components/ui/button.tsx` | `shadcn/ui` base button primitive |
| `src/components/ui/card.tsx` | `shadcn/ui` base card primitive |
| `src/popup/main.tsx` | Imports `tokens.css` and mounts `#tab-cadence-root` |
| `src/popup/Popup.tsx` | Fixed 400px M3 shell with overflow containment and reduced-motion support |
| `src/popup/components/Header.tsx` | App title, `Preview` badge outside Chrome, Light/Dark toggle, disabled Dashboard button |
| `src/popup/components/SummaryCard.tsx` | Large live-ticking total time (`tabular-nums`), active-site pill, and session timer |
| `src/popup/components/DomainList.tsx` | Donut chart (top 5 sites + "Other") and sortable M3 progress bars (Time / Visits / Name) |

### `chrome.storage.local` Schema

Daily buckets are keyed by local-timezone `YYYY-MM-DD` strings so browsing near midnight counts under the day you actually experienced. `theme` is optional (`"light" | "dark"`) and defaults to your OS `prefers-color-scheme` until toggled.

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

### Runtime Message Contract

- `{ type: "GET_LIVE_STATE" }` → `{ activeDomain, sessionStartTimestamp, lastTickTimestamp, todayStats }`
- `{ type: "SET_THEME", theme: "light" | "dark" }` → `{ ok: boolean }`

### Debugging & Reloading Tips

- **After code changes:** Run `npm run build`, then click the **Reload** icon on the Tab Cadence card in `chrome://extensions`.
- **Inspect background tracking:** On `chrome://extensions`, click **Inspect views: service worker** to view background logs, test termination recovery, or inspect `chrome.storage.local`.
- **Inspect popup UI:** Click the pinned extension icon, right-click anywhere inside the popup, and choose **Inspect**.

### Verification Checklist

- [ ] `npm run lint` finishes with zero errors.
- [ ] `npm run build` succeeds with zero TypeScript, Tailwind, or bundling errors and outputs `dist/`.
- [ ] Loading `dist/` in `chrome://extensions` shows zero manifest or service-worker errors.
- [ ] Switching tabs, changing URLs, focusing another app, or going idle for 60s updates `chrome.storage.local` under today's local `YYYY-MM-DD` key.
- [ ] Terminating the service worker in DevTools (**Inspect views: service worker**), switching tabs, and reopening the popup recovers active tracking state and ticks smoothly without jitter.

---

## Roadmap (Phase 2+) & More Docs

Planned for future phases:

- Full-page analytics dashboard (the header **Dashboard** button stays intentionally disabled in Phase 1).
- Settings page (idle threshold, excluded domains, data export/import).
- Google Calendar OAuth integration (`chrome.identity`).
- Mobile layout support.

See also: [AGENT.md](./AGENT.md) (project working rules) and [doc/phase-1-notes.md](./doc/phase-1-notes.md) (Phase 1 technical notes).
