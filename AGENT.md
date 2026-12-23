# Tab Cadence — Agent Rules

## 1. Keep Code Simple
Avoid over-engineering and unnecessary abstractions.
Do not wrap one-off code in extra helper files; only extract shared functions when reused in 2+ places.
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
Keep each file focused on one clear job and under ~400 lines; split by responsibility when it grows larger.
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

## 7. Packages and Dependencies
Before building something new or complex, search the web and npm for a well-maintained package that solves the exact need.
Reuse already-installed packages first, and avoid adding heavy or redundant packages for trivial tasks.
Whenever you install a package, report: {Package Name} | {Package Version} | {Package Manager} | {Package Author} | {Package Review (Stars)}.
If live stars or author info cannot be verified, write "unverified" instead of guessing.

## 8. MCP Tools
Use `context7` before writing code for third-party libraries or newly installed packages to verify current APIs.
Use `chrome-devtools` after `npm run build` to verify UI layout, light/dark tokens, and zero console errors.
Use `coderabbit` to review completed feature slices or PRs before finalizing changes.
Use `swarm` only for large, independent parallel tasks (or full-page UX checks)—skip it for small single-file edits.