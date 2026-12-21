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
