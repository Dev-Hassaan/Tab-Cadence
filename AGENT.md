# Tab Cadence — Agent Rules

## Code
- Keep it simple. Build only what was asked.
- Extract shared code only when it's used in 2+ places.
- Use clear names. Keep each file to one job and under 400 lines.

## Guardrails
- Only `src/background/` writes to `chrome.storage.local`.
- Never use `localStorage`, `@mui/material`, `@mui/icons-material`, or CDN fonts or scripts.
- Never use `setInterval` in the service worker. Date keys are local `YYYY-MM-DD`.
- No shared runtime imports between `src/background/` and the screens.

## UI
- Use `src/styles/tokens.css` and keep the popup 400px wide.
- Use `@material-symbols-svg/react/rounded` icons, replacing any Lucide icons from `shadcn/ui`.

## Packages
- Reuse installed packages first. Search npm before building something complex.
- Report every install: name, version, package manager, author and stars ("unverified" if unknown).

## Tools
- Use `context7` before writing code for a third-party library.
- Use `chrome-devtools` to check layout, both themes and console errors.
- Use `coderabbit` to review each feature or PR.
- Use `swarm` only for large, independent tasks.
- If a tool isn't available, say what wasn't checked.

## Finishing
- `npm test`, `npm run lint` (0 errors) and `npm run build` must pass. Never commit `dist/`.
- Update `README.md` for features, install steps or permissions, and `doc/` for design, data or testing.

## Writing
- In chat, use plain words, explain terms, and say what changed and why.
- `README.md` describes the app as it is now: no change logs, plans or to-do lists.

## Branches
- `type/short-description` from the latest `main`, one per pull request.
- Types: `feat`, `fix`, `ui`, `docs`, `refactor`, `perf`, `test`, `chore`.