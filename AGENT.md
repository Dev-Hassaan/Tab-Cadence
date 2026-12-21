# Tab Cadence — Agent Rules

## 1. Keep Code Simple
Avoid over-engineering and unnecessary abstractions.
Do not wrap straightforward one-off code in extra helper functions.
Build only what the current phase asks for.

## 2. Explain Simply
Explain every change in plain, everyday words that a child can understand.
Avoid heavy jargon unless you define it right away.
Focus on what changed and why it helps the user.

## 3. Document Placement
Keep `README.md` (and this `AGENT.md`) in the project root.
Put every other guide, spec, and technical note inside `doc/`.
Do not create `ARCHITECTURE.md` in the root folder.

## 4. Readable and Maintainable
Write clear, straightforward code with obvious names.
Keep each file focused on one clear job for both humans and AI.
Prefer small, easy-to-follow edits over clever tricks.

## 5. Extension Guardrails
Never use `localStorage`, `@mui/material`, or `@mui/icons-material`.
Never use `setInterval` inside the MV3 service worker.
Only `src/background/` may write to `chrome.storage.local`.
