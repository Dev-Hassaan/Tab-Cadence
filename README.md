<p align="center">
  <img src="public/icons/icon-128.png" alt="Tab Cadence icon" width="96">
</p>

<h1 align="center">Tab Cadence</h1>

<p align="center">
  <b>See where your browsing time really goes, without sending it anywhere.</b><br>
  A time tracker for Chrome that keeps everything on your own computer.
</p>

<p align="center">
  <img src="doc/screenshots/dashboard-dark.png" alt="Tab Cadence dashboard" width="800">
</p>

<p align="center">
  <img src="doc/screenshots/popup-dark.png" alt="Tab Cadence popup" width="228">
  <img src="doc/screenshots/rewards-dark.png" alt="Tab Cadence rewards page" width="562">
</p>

## ✨ What you get

- ⏱️ **Hands-free tracking.** Just browse. It pauses when you step away.
- 🍩 **Today at a glance.** Your total, a donut chart and your top sites, one click away.
- 📊 **A full dashboard.** Trends, a year-long heatmap and a searchable site table.
- 🧭 **Your day, hour by hour.** A timeline and session log you can tidy up.
- 🔥 **Streaks and badges.** Set a daily budget and see how long you can keep it.
- 💾 **Your data stays yours.** Back it up, bring it back or export it any time.

## 🚀 Get started

You need [Node.js](https://nodejs.org/) 20.19 or newer (or 22.12 or newer) and Google Chrome.

1. Download this project and open its folder in a terminal.
2. Install and build:

   ```bash
   npm install
   npm run build
   ```

3. Open `chrome://extensions` and turn on **Developer mode**.
4. Click **Load unpacked** and choose the `dist` folder.
5. Pin **Tab Cadence** from the puzzle-piece menu. That's it! 🎉

**Updating?** Run step 2 again, then click **Reload** on the extension. Don't remove it, or your history goes with it.

## 🔒 Your privacy

No account, no servers, no tracking of you. Only site names are saved, never full addresses or page titles.

| Chrome permission | Why it's needed |
|---|---|
| `tabs` | To know which site you're on |
| `idle` | To stop counting when you're away |
| `storage` | To save your history on your computer |
| `alarms` | To save progress regularly |
| `favicon` | To show each site's icon |

## 📚 Want to know more?

- [How it works](doc/architecture.md)
- [What gets saved](doc/data.md)
- [Testing](doc/testing.md)
