# Testing Tab Cadence

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Opens the screens in a normal tab with sample data |
| `npm test` | Runs the tests in `tests/` |
| `npm run lint` | Checks the code |
| `npm run build` | Checks types and builds `dist/` |
| `npm run preview` | Serves the built files |

On Windows PowerShell, if `npm` is blocked by the script policy, use `npm.cmd`.

## Before finishing a change

- [ ] `npm test` passes
- [ ] `npm run lint` shows no errors
- [ ] `npm run build` succeeds
- [ ] `dist/` is not committed

## Manual check in Chrome

Load `dist/` with **Load unpacked**, then check:

**Tracking**
- [ ] Time is added when switching tabs or sites
- [ ] It stops when you use another app, go idle or lock the screen
- [ ] A video keeps counting without mouse movement
- [ ] Music in another tab shows as listening time only
- [ ] Stopping the service worker and reopening the popup carries on cleanly
- [ ] The extension's own pages are never tracked

**Screens**
- [ ] The popup is 400px wide and its total ticks
- [ ] **Dashboard** opens one tab, and a second click focuses it
- [ ] Every timeframe updates the cards, charts and table
- [ ] The heatmap shows daily totals on hover and with the arrow keys
- [ ] Refreshing the dashboard keeps you on the same page
- [ ] Table sorting, search, **Group subdomains** and **Exclude** work
- [ ] The Activity page shows the log, and deleting a session updates totals
- [ ] A daily budget shows the streak and Rewards page
- [ ] Light and dark both look right, with no white flash
- [ ] A narrow window still fits without sideways scrolling

**Toolbar badge**
- [ ] No time shows until **Show Time on the Toolbar Icon** is turned on, and it goes when turned off
- [ ] `<1m`, `1h24` and the pause mark fit and are easy to read
- [ ] With the setting on, pause, idle, lock and excluded pages show the pause mark
- [ ] With the setting off, only your own pause and excluded sites show it
- [ ] Passing the daily budget or a site limit turns it orange, and the hover text says why

**Settings and backups**
- [ ] Idle timeout, pause and excluded sites apply without reloading
- [ ] Export, clear history, then import brings everything back
