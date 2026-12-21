# Tab Cadence — Improvement & Cleanup Plan

Welcome! Since this is your first Chrome extension, this plan is written in plain language and kept **flexible**. Items 1–4 and Item 6 have been **applied** to the project, and Item 5 has been tested in Chrome.

---

## Quick Glossary (Everyday Meanings)

- **Manifest V3 (MV3):** Chrome's modern rulebook for extensions. It focuses on privacy, speed, and battery life.
- **Service worker:** The extension's invisible background helper (`src/background/service-worker.ts`). Chrome can put it to sleep when idle and wake it up when an event happens.
- **CDN link:** A font, script, or stylesheet loaded from an outside website. CDNs fail when you are offline and can break parts of an app during server outages or maintenance.
- **Linting (`oxlint`):** An automated spell-checker for code that spots common mistakes and style warnings.
- **CSS scoping:** Applying a style (like `width: 400px`) only to one specific screen (the popup) instead of every page in the extension.

---

## Item 1: Refresh `AGENT.md` (Finalized 6-Rule Draft)

### What changed based on your comments
- **Rule 2 (Explain Simply):** Keeps plain everyday words for chat replies and `README.md`, while allowing exact technical terms inside `doc/` when briefly explained.
- **Rule 3 (Document Placement):** Removed the line *"Do not create `ARCHITECTURE.md` in the root folder."* so the rule stays clean and simple.
- **Rule 5 (Extension Guardrails):** Keeps the **No-CDN** policy so Tab Cadence stays offline-safe and doesn't break when an outside CDN has server issues or maintenance. Also keeps the local `YYYY-MM-DD` date rule and the reminder to avoid sharing runtime imports between `src/background/` and `src/popup/` unless `manifest.json` enables `"type": "module"`.
- **Rule 6 (UI, Docs, and Verification):** Now includes your **Option B** icon rule so AI agents automatically replace Lucide icons with Material Symbols whenever adding or updating `shadcn/ui` components.

### Finalized `AGENT.md` Draft

```markdown
# Tab Cadence — Agent Rules

## 1. Keep Code Simple
Avoid over-engineering and unnecessary abstractions.
Do not wrap straightforward one-off code in extra helper functions.
Build only what the current phase asks for.

## 2. Explain Simply
Use plain, everyday words in chat replies and `README.md` so anyone can follow along.
Define technical terms right away when you need them.
Notes inside `doc/` may use exact technical terms when briefly explained.
Focus on what changed and why it helps the user.

## 3. Document Placement
Keep `README.md` (and this `AGENT.md`) in the project root.
Put every other guide, spec, and technical note inside `doc/`.

## 4. Readable and Maintainable
Write clear, straightforward code with obvious names.
Keep each file focused on one clear job for both humans and AI.
Prefer small, easy-to-follow edits over clever tricks.

## 5. Extension Guardrails
Never use `localStorage`, `@mui/material`, `@mui/icons-material`, or external CDN fonts/scripts (keeps the app offline-safe).
Never use `setInterval` in the MV3 service worker; always key dates by local `YYYY-MM-DD`.
Only `src/background/` may write to `chrome.storage.local`.
Avoid sharing runtime imports between `src/background/` and `src/popup/` unless `manifest.json` enables `"type": "module"`.

## 6. UI, Docs, and Verification
Use tokens from `src/styles/tokens.css`, keep the popup `400px` wide, and use `@material-symbols-svg/react/rounded` icons.
When adding or updating `shadcn/ui` components, replace any Lucide icons with Material Symbols to keep the Google theme consistent.
Update `README.md` whenever you add or change files, permissions, or storage keys.
Run `npm run lint` (0 errors) and `npm run build` before finishing, and never commit `dist/`.
```

> **Note:** On Windows PowerShell, if `npm` scripts are blocked, run `npm.cmd` instead. That tip stays in `README.md` so `AGENT.md` stays short and works on every operating system.

---

## Item 2: Icon Setup (**Decided: Option B — Single Icon Pack**)

### Your decision
Because you prefer the Google Material look across your tracker, we will stick with **Material Symbols** (`@material-symbols-svg/react/rounded`) as our single icon pack.

- Whenever a `shadcn/ui` component is added or updated, any Lucide icon it brings in gets swapped for a matching Material Symbol.
- This rule is baked directly into **Rule 6** of the finalized `AGENT.md` draft above so AI agents follow it automatically.
- **Good news:** `lucide-react` currently has **zero imports** anywhere inside `src/`. When we apply the plan, we can optionally uninstall `lucide-react` from `package.json` to keep dependencies clean.

---

## Item 3: Unused `shadcn/ui` Starter Files & 1 Lint Warning (**Decided: Option A — Keep for Phase 2**)

### Your decision
Keep `src/components/ui/button.tsx` and `src/components/ui/card.tsx` in place for testing, previewing, and upcoming Phase 2 work (Dashboard and Settings). For now, `npm run lint` only needs **0 errors** (the 1 harmless warning inside `button.tsx` is fine to leave alone).

---

## Item 4: `400px` Popup Width & Phase 2 Responsiveness (**Decided: Option A — Wait for Phase 2**)

### Your decision
Leave `src/styles/tokens.css` as-is during Phase 1 to keep things simple. When we start building the full-page Dashboard in Phase 2, we will scope the `400px` width rule to just the popup and add responsive layouts for the dashboard.

---

## Item 5: First-Time Real Chrome Test Walkthrough (At Your Own Pace)

There are two ways to view Tab Cadence:
1. **UI Preview (`npm run dev` → `http://localhost:5173/`):** Fast for checking colors, layout, sorting, and animations. It uses **sample data** because a regular browser tab cannot track your other Chrome tabs.
2. **Real Extension (built into `dist/` and loaded in Chrome):** Runs the real background service worker and tracks actual browsing time.

Whenever you're ready to try the real extension in Chrome, here is the easy 5-step checklist:

- [x] **1. Build it:** Run `npm run build` (or `npm.cmd run build` on Windows PowerShell). This creates the `dist/` folder.
- [x] **2. Open Chrome extensions:** Visit `chrome://extensions` and turn on **Developer mode** (top-right toggle).
- [x] **3. Load it:** Click **Load unpacked** and choose the `dist/` folder.
- [x] **4. Browse a few real sites:** Pin **Tab Cadence** from the puzzle-piece menu, visit 2–3 websites, wait a few seconds, and open the popup to watch real time appear.
- [ ] **5. Peek under the hood (optional):** Back on `chrome://extensions`, click **Inspect views: service worker** to see the background helper, and click the **Reload** button on the Tab Cadence card anytime after rebuilding.

---

## Item 6: Keep Timer Ticking While Popup Is Open (Windows Focus Fix)

### What happened
On Windows, Chrome treats an extension popup like a tiny separate window floating above the browser. Clicking the **Tab Cadence** icon briefly moves focus off the main Chrome window onto the popup, which tricked our background helper into thinking you had left Chrome and showing **Paused — Idle / unfocused**.

### How we fixed it
- Uses Chrome's built-in `chrome.runtime.getContexts` check plus a tiny open/close connection (`port`) between `src/hooks/useLiveStats.ts` and `src/background/service-worker.ts` — **zero extra permissions** needed in `manifest.json`.
- While Tab Cadence's own popup is open on a normal, non-minimized browser window, the active website timer keeps ticking live so users immediately see it working.
- It still pauses right away if you switch to another app (which closes the popup), minimize Chrome, sit idle for 60 seconds, or view an internal page (`chrome://`, `edge://`, `about:`, or New Tab).

---

## Finalized Decisions

| Item | Topic | Finalized Decision |
| --- | --- | --- |
| **1** | Update `AGENT.md` | **6-rule draft above** (`ARCHITECTURE.md` line removed; no-CDN rule kept for offline safety; Material Symbols rule added) |
| **2** | Icon setup | **Option B — Single Icon Pack** (Material Symbols only; replace Lucide on `shadcn/ui` additions) |
| **3** | Unused `button.tsx` / `card.tsx` | **Option A — Keep for Phase 2** (require 0 lint errors for now) |
| **4** | Scoping the `400px` CSS width rule | **Option A — Wait for Phase 2** (scope & add responsiveness alongside the Dashboard) |
| **5** | Try loading `dist/` in Chrome | Loaded & tested on real sites |
| **6** | Keep timer ticking while popup is open | **Applied** (Windows popup-focus fix, no extra permissions) |

### Status (Applied)
- [x] Updated `AGENT.md` with the finalized 6-rule draft above (which also removes the `ARCHITECTURE.md` line).
- [x] Uninstalled the unused `lucide-react` package (`npm.cmd uninstall lucide-react`).
- [x] Kept `button.tsx`, `card.tsx`, and `src/styles/tokens.css` untouched for Phase 2.
- [x] Item 5: Loaded `dist/` in `chrome://extensions` and tested real tab tracking.
- [x] Item 6: Fixed the Windows popup-focus pause issue so active websites keep ticking while the popup is open.
- [x] Verified live ticking on real websites in Chrome (while `chrome://newtab/` and internal browser pages stay intentionally paused).

### Future Optimization Note (Saved for Phase 2+)
When Tab Cadence grows with the full-page Dashboard and extra components, revisit popup bundle size (`dist/assets/popup-*.js`, ~733 kB uncompressed / ~232 kB compressed today):
- **Level 1 (Quick cleanup):** Switch `import * as RechartsPrimitive from "recharts"` in `src/components/ui/chart.tsx` to named imports, and replace simple popup fade/width animations with lightweight CSS transitions.
- **Level 2 (Code splitting):** Configure `vite.config.ts` to split heavy libraries (React, Recharts) into separate chunks while keeping `dist/service-worker.js` standalone.
- **Level 3 (Ultra-fast popup):** Use a tiny pure-SVG donut chart inside the `400px` popup and save Recharts for the Phase 2 full-page Dashboard.
