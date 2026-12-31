# What Tab Cadence saves

Everything is kept in `chrome.storage.local`, on your computer. Only site names are saved, such as `github.com`, never full addresses or page titles. `www.` is removed.

Days use your local date (`YYYY-MM-DD`). Times like `start` are milliseconds, and durations are seconds.

## Keys

| Key | What it holds |
|---|---|
| `dailyRecords` | Totals for each day and site |
| `sessions:YYYY-MM-DD` | The session log, one key per day |
| `activeSession` | The session running now |
| `listeningSession` | Background sound playing now |
| `lastVisit` | The last site and when it ended, to count visits |
| `settings` | Your choices |
| `badges` | Badges and the day each was earned |
| `theme` | `system`, `light` or `dark` |

A failed save is noted as `saveError` in `chrome.storage.session`, which empties when Chrome closes.

## Example

```json
{
  "dailyRecords": {
    "2026-12-21": {
      "date": "2026-12-21",
      "totalSeconds": 2100,
      "domains": {
        "github.com": { "domain": "github.com", "seconds": 2100, "visits": 8, "lastVisited": 1797864000000 }
      },
      "listening": { "totalSeconds": 600, "domains": { "music.youtube.com": 600 } }
    }
  },
  "sessions:2026-12-21": [
    { "domain": "github.com", "start": 1797861900000, "end": 1797864000000, "type": "active", "reason": "switched" }
  ],
  "activeSession": {
    "domain": null,
    "tabId": null,
    "windowId": null,
    "sessionStartTimestamp": null,
    "lastTickTimestamp": null,
    "isPaused": true
  },
  "listeningSession": null,
  "lastVisit": { "domain": "github.com", "endedAt": 1797864000000 },
  "settings": {
    "idleTimeoutSeconds": 60,
    "excludedDomains": ["example.com"],
    "isTrackingPaused": false,
    "retentionDays": null,
    "trackWatching": true,
    "trackListening": true,
    "dailyBudgetMinutes": 240,
    "siteLimits": { "youtube.com": 30 },
    "rewardsEnabled": true,
    "showTimeBadge": false
  },
  "badges": { "first-week": "2026-12-07" },
  "theme": "system"
}
```

A session ends with one of these reasons: `switched`, `idle`, `locked`, `unfocused`, `paused`, `left`, `stopped`, `midnight` or `closed`.

## Backups

**Export** saves a file with `exportedAt`, `version` (2), `dailyRecords`, `sessions`, `badges` and `settings`. The theme isn't included. The file holds your browsing history, so keep it private.

**Import** merges the file with what you have:

- For the same day and site, the larger numbers win, so nothing is counted twice.
- Sessions already saved are skipped.
- Each badge keeps its earliest date.
- Settings in the file **replace** your current ones, including whether tracking is paused.

Older backups without a session log or badges still import.

## Deleting

- **Auto-delete** (90 days or 1 year) removes older daily totals and session logs.
- **Clear All History** removes history, the session log and badges. Settings and theme stay.
- **Removing the extension** deletes everything.
