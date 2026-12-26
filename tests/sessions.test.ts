import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DailyRecord, SessionEntry } from '../src/types/tracking'
import { startWorker, type Worker } from './harness'

const START = new Date(2026, 2, 10, 12, 0, 0)

function log(worker: Worker, key = '2026-03-10'): SessionEntry[] {
  return (worker.store[`sessions:${key}`] as SessionEntry[] | undefined) ?? []
}

function record(worker: Worker, key = '2026-03-10'): DailyRecord {
  return (worker.store.dailyRecords as Record<string, DailyRecord>)[key]
}

function logged(worker: Worker, type: SessionEntry['type'], key?: string): number {
  return log(worker, key)
    .filter((entry) => entry.type === type)
    .reduce((sum, entry) => sum + (entry.end - entry.start) / 1000, 0)
}

async function browsing(url = 'https://github.com/private/page?q=1') {
  const worker = await startWorker()
  const tab = worker.openTab(url)
  await worker.switchTo(tab)
  return { worker, tab }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(START)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('session log', () => {
  it('writes one entry when a session ends, with the domain only', async () => {
    const { worker } = await browsing()
    await worker.run(75)
    await worker.switchTo(worker.openTab('https://example.com'))

    expect(log(worker)).toEqual([
      {
        domain: 'github.com',
        start: START.getTime(),
        end: START.getTime() + 75_000,
        type: 'active',
        reason: 'switched',
      },
    ])
  })

  it('records why each session ended', async () => {
    const { worker, tab } = await browsing()
    await worker.run(30)
    await worker.idle('idle')
    await worker.idle('active')
    await worker.run(30)
    await worker.idle('locked')
    await worker.idle('active')
    await worker.run(30)
    await worker.focus(false)
    await worker.focus(true)
    await worker.run(30)
    await worker.send({ type: 'UPDATE_SETTINGS', settings: { isTrackingPaused: true } })
    await worker.send({ type: 'UPDATE_SETTINGS', settings: { isTrackingPaused: false } })
    await worker.run(30)
    tab.url = 'chrome://settings'
    await worker.alarm()

    expect(log(worker).map((entry) => entry.reason)).toEqual([
      'idle',
      'locked',
      'unfocused',
      'paused',
      'left',
    ])
  })

  it('adds up to the day total, for active and listening time', async () => {
    const worker = await startWorker()
    const music = worker.openTab('https://music.example.com', { audible: true })
    const work = worker.openTab('https://github.com')
    await worker.switchTo(work)
    for (let i = 0; i < 4; i += 1) {
      await worker.run(47)
      await worker.switchTo(worker.openTab(`https://site${i}.com`))
      await worker.run(13)
      await worker.switchTo(work)
    }
    music.audible = false
    await worker.idle('locked')

    expect(logged(worker, 'active')).toBe(record(worker).totalSeconds)
    expect(logged(worker, 'listening')).toBe(record(worker).listening?.totalSeconds)
  })

  it('splits an entry at midnight', async () => {
    vi.setSystemTime(new Date(2026, 2, 10, 23, 59, 0))
    const { worker } = await browsing()
    await worker.run(150)
    await worker.idle('locked')

    expect(log(worker).map((entry) => entry.reason)).toEqual(['midnight'])
    expect(logged(worker, 'active')).toBe(record(worker).totalSeconds)
    expect(logged(worker, 'active', '2026-03-11')).toBe(record(worker, '2026-03-11').totalSeconds)
    expect(logged(worker, 'active', '2026-03-11')).toBe(90)
  })

  it('logs the session that was open when Chrome closed', async () => {
    const first = await browsing()
    await first.worker.run(60)
    vi.setSystemTime(Date.now() + 8 * 3600_000)
    const reopened = await startWorker(first.worker.store)
    reopened.events.startup.emit()
    await reopened.settle()

    expect(log(reopened)).toMatchObject([{ reason: 'closed', end: START.getTime() + 60_000 }])
  })

  it('is removed by Clear All History and by auto-delete', async () => {
    const old = [{ domain: 'a.com', start: 1, end: 2001, type: 'active', reason: 'switched' }]
    const worker = await startWorker({ 'sessions:2025-01-01': old, 'sessions:2026-03-09': old })

    await worker.send({ type: 'UPDATE_SETTINGS', settings: { retentionDays: 90 } })
    expect(worker.store['sessions:2025-01-01']).toBeUndefined()
    expect(worker.store['sessions:2026-03-09']).toBeDefined()

    await worker.send({ type: 'CLEAR_HISTORY' })
    expect(worker.store['sessions:2026-03-09']).toBeUndefined()
  })

  it('imports without duplicating entries, and still accepts old backups', async () => {
    const { worker } = await browsing()
    await worker.run(60)
    await worker.idle('locked')
    const dailyRecords = worker.store.dailyRecords
    const sessions = { '2026-03-10': log(worker) }

    await expect(worker.send({ type: 'IMPORT_DATA', dailyRecords })).resolves.toMatchObject({
      ok: true,
    })
    await worker.send({ type: 'IMPORT_DATA', dailyRecords, sessions })
    await worker.send({ type: 'IMPORT_DATA', dailyRecords, sessions })

    expect(log(worker)).toHaveLength(1)
    await expect(
      worker.send({ type: 'IMPORT_DATA', dailyRecords, sessions: { nope: [] } }),
    ).resolves.toMatchObject({ ok: false })
  })

  it('reports a failed save and clears the warning after the next good one', async () => {
    const { worker } = await browsing()
    worker.state.failWrites = true
    await worker.run(30)

    expect(worker.state.session.saveError).toMatchObject({
      message: expect.stringMatching(/quota/i),
    })
    expect(worker.state.badge).toBe('!')

    worker.state.failWrites = false
    await worker.run(30)
    expect(worker.state.session.saveError).toBeUndefined()
    expect(worker.state.badge).toBe('')
  })
})
