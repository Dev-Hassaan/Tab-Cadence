# Master Prompt — Tab Cadence Phase 1 (Greenfield Build)

Build **Tab Cadence** from scratch in this empty workspace. It is a local-first, desktop-first **Chrome Extension (Manifest V3)** that tracks active tab, window, and idle time and displays it in a 400px Material Design 3 popup. Nothing exists yet, so do not reference replacing existing files.

Execute strictly in this order:
**1. Install tech stack -> 2. Generate Markdown docs -> 3. Structure folders -> 4. Wire, build & verify -> 5. Commit & push to GitHub.**

## 1. Install Tech Stack & Run Setup Commands (Do First)

Verify Node.js 18+ is available, then run these commands in the project root before creating application files:

```bash
npm create vite@latest . -- --template react-ts
npm install tailwindcss @tailwindcss/vite framer-motion @material-symbols-svg/react recharts
npm install -D @types/chrome
npx shadcn@latest init
npx shadcn@latest add chart
```

### Naming & Strict Prohibitions

* Set `"name": "tab-cadence"` in `package.json` (lowercase kebab-case) and `"name": "Tab Cadence"` in `manifest.json` (human-readable title) so there are no runtime or tooling conflicts with the `Tab-Cadence` GitHub repository name.
* Do **not** install or import `@mui/material` or `@mui/icons-material`.
* Do **not** use `localStorage` anywhere.
* Do **not** use `setInterval` inside the MV3 service worker (use event timestamps + `chrome.alarms`).
* Do **not** build Phase 2+ features yet (full-page dashboard, settings page, Google Calendar OAuth via `chrome.identity`, mobile support).

## 2. Generate Markdown Files (Do Second)

* **`AGENT.md` (project root):** Keep **every rule section strictly under 5 lines**. Include concise rules that force the agent to:
  1. Prevent over-engineering and avoid wrapping simple code in unnecessary helper functions.
  2. Explain every change in plain, non-technical language that a child can understand.
  3. Keep `README.md` in the root and place all other project documentation inside the dedicated `doc/` folder.
  4. Keep the codebase simple, readable, and maintainable for both the AI agent and the developer.
* **`README.md` (project root):** Include Tab Cadence's app context, MV3 architecture, folder ownership map, local-timezone `YYYY-MM-DD` `chrome.storage.local` schema, build/load instructions, and verification checklist. (Do **not** create `ARCHITECTURE.md`.)
* **`doc/` folder:** Create the dedicated `doc/` directory (e.g., with a brief `doc/phase-1-notes.md` or `.gitkeep` placeholder) for all additional technical notes and future phase docs.

## 3. Create Folder Structure & Design Tokens (Do Third)

Scaffold this exact Phase 1 layout:

```text
tab-cadence/
├── .gitignore                    # Excludes node_modules/, dist/, .env*, OS/editor junk
├── AGENT.md                      # Short rules (<5 lines per rule)
├── README.md                     # App context, schema, ownership & setup guide (root)
├── doc/                          # Dedicated folder for all other project docs & notes
├── manifest.json                 # Minimal MV3 config (tabs, idle, storage, alarms)
├── package.json                  # React, TS, Vite, Tailwind, Recharts, Motion, icons
├── tsconfig.json
├── vite.config.ts                # Bundles popup (index.html) + standalone service-worker.ts
├── index.html                    # Popup entry point (#tab-cadence-root, 400px width)
└── src/
    ├── types/
    │   └── tracking.ts           # DomainStats, DailyRecord, StorageSchema, LiveTrackingState
    ├── styles/
    │   └── tokens.css            # Chrome-safe M3 Google Blue (#1A73E8) light/dark tokens
    ├── data/
    │   └── mockStats.ts          # Realistic mock data for UI preview only
    ├── background/
    │   └── service-worker.ts     # Pure Chrome event listeners + chrome.storage.local writes (zero React)
    ├── hooks/
    │   └── useLiveStats.ts       # Reads storage, subscribes to changes, 1s popup-only timer
    ├── components/
    │   └── ui/
    │       └── chart.tsx         # shadcn/ui Recharts wrappers
    └── popup/
        ├── main.tsx              # Imports tokens.css, mounts #tab-cadence-root
        ├── Popup.tsx             # Fixed 400px M3 container with overflow containment
        └── components/
            ├── Header.tsx        # Title, Light/Dark toggle, disabled Dashboard button
            ├── SummaryCard.tsx   # Big live-ticking total time (tabular-nums)
            └── DomainList.tsx    # Donut chart + sortable M3 progress bars
```

### `src/styles/tokens.css` Requirements

* Define clean **Material Design 3** tokens seeded with **Google Blue (`#1A73E8`)** on `:root` and dark mode on `.dark` / `[data-theme="dark"]` (compatible with Tailwind v4 and `shadcn/ui`).
* Include color roles (`primary`, `on-primary`, `primary-container`, `surface`, `surface-container-*`, `on-surface`, `on-surface-variant`, `outline`, `error`, `tertiary`), chart tokens (`--chart-1` to `--chart-6`), shape radii, typography scale, `--chrome-popup-width: 400px`, and `.tabular-nums`.
* Respect `prefers-reduced-motion: reduce` for animations.
* Zero external CDN fonts or stylesheets that could violate Manifest V3 CSP.

## 4. Wire Contracts, Build & Verify (Do Fourth)

* **MV3 Bundling (`vite.config.ts` & `manifest.json`):** Configure Vite so `src/background/service-worker.ts` compiles cleanly as a standalone MV3 service worker (no broken shared ES chunk imports). Ensure `dist/manifest.json` points to the exact built service worker path and requests only `tabs`, `idle`, `storage`, and `alarms`.
* **Storage Ownership & Resilience (`src/background/service-worker.ts`):**
  * Only `src/background/` may write to `chrome.storage.local`.
  * Key daily records by **local-timezone `YYYY-MM-DD`** (not UTC).
  * Ignore restricted URLs (`chrome://`, `edge://`, `about:`, new tab pages).
  * Treat `chrome.windows.WINDOW_ID_NONE` and idle states as unfocused/paused.
  * Persist active session and `lastTickTimestamp` plus a periodic `chrome.alarms` flush so MV3 service-worker termination never loses in-flight browsing time.
  * Listen for `GET_LIVE_STATE` messages and reply with `{ activeDomain, sessionStartTimestamp, lastTickTimestamp, todayStats }`.
* **Popup & Live Hook (`src/hooks/useLiveStats.ts` & `src/popup/`):**
  * Keep `useLiveStats.ts` strictly read-only on storage, running the 1-second live-ticking timer **only while the popup is open**.
  * Use `@material-symbols-svg/react` (`/rounded` style) for icons, `shadcn/ui` Charts (Recharts) for the donut chart, and Motion (`framer-motion`) lightly while honoring `prefers-reduced-motion`.
  * Keep popup width fixed around `400px` with clean vertical scrolling/overflow handling.

### Done Criteria (Must Verify Before Pushing)

1. `npm run build` succeeds with zero TypeScript, Tailwind, or bundling errors and outputs `dist/`.
2. Loading `dist/` in `chrome://extensions` (**Developer mode** -> **Load unpacked**) shows zero manifest or service-worker errors.
3. Switching tabs, changing URLs, focusing another app, or going idle updates `chrome.storage.local` under today's local `YYYY-MM-DD` key.
4. Terminating the service worker in DevTools (**Inspect views: service worker**), switching tabs, and reopening the popup recovers active tracking state and ticks smoothly without jitter.

## 5. Commit & Push to GitHub (Do Fifth)

Once all Done Criteria pass:

1. Verify `.gitignore` excludes `node_modules/`, `dist/`, `.env*`, and OS/editor files.
2. Run `git status` after staging to confirm no build artifacts or secrets are included.
3. Initialize Git and push to the remote repository:

```bash
git init
git add .
git status
git commit -m "feat: initial Phase 1 Tab Cadence setup"
git branch -M main
git remote add origin https://github.com/Dev-Hassaan/Tab-Cadence.git
git push -u origin main
```