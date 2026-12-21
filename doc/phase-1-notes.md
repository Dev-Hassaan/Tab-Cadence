# Tab Cadence — Phase 1 Technical Notes

## Standalone MV3 Service Worker Bundling

`vite.config.ts` compiles `src/background/service-worker.ts` as its own Rollup entry outputting `dist/service-worker.js`. Because the service worker only uses `import type` from `src/types/tracking.ts` and has zero runtime imports, Rollup emits a self-contained script with no broken shared chunk imports. Root `manifest.json` is emitted straight into `dist/manifest.json` by a small inline Vite plugin.

## Local-Timezone Midnight Splitting

Daily buckets use `YYYY-MM-DD` built from the device's local `getFullYear()`, `getMonth() + 1`, and `getDate()`. When an active browsing session spans local midnight, `flushElapsed` splits whole elapsed seconds across each calendar day so yesterday and today both stay accurate.

## Service Worker Termination & Recovery

Chrome can terminate an MV3 service worker at any time when idle. Tab Cadence handles this by:

- Persisting `activeSession` (including `sessionStartTimestamp` and `lastTickTimestamp`) on every state change.
- Scheduling a periodic `chrome.alarms` flush (`tab-cadence-flush`, every 30 seconds) instead of `setInterval`.
- Advancing `lastTickTimestamp` only by whole flushed seconds while active, preserving sub-second remainders so the popup ticks without jitter.
- Reconciling and flushing elapsed time immediately on `GET_LIVE_STATE`, alarm wakeups, and tab/window/idle events.

## Single-Writer Storage Rule

Only `src/background/service-worker.ts` writes to `chrome.storage.local`, through a serialized promise queue that prevents race conditions between overlapping browser events. The popup hook `src/hooks/useLiveStats.ts` stays strictly read-only, subscribes to `chrome.storage.onChanged`, and sends `SET_THEME` messages when the user toggles Light/Dark mode.

## Deferred to Phase 2+

- Full-page dashboard view (the header Dashboard button stays intentionally disabled).
- Settings page (idle threshold, domain exclusions, export/import).
- Google Calendar OAuth integration via `chrome.identity`.
- Mobile layout support.
