import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DailyRecord } from '../src/types/tracking'
import { startWorker, type Worker } from './harness'

const START = new Date(2026, 2, 10, 12, 0, 0)

function day(worker: Worker, key = '2026-03-10'): DailyRecord | undefined {
  return (worker.store.dailyRecords as Record<string, DailyRecord> | undefined)?.[key]
}

async function browsing(url = 'https://github.com/a') {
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

describe('gaps', () => {
  it('adds nothing for the hours Chrome was closed', async () => {
    const first = await browsing()
    await first.worker.run(60)

    vi.setSystemTime(Date.now() + 8 * 3600_000)
    const reopened = await startWorker(first.worker.store)
    reopened.openTab('https://github.com/a')
    reopened.events.startup.emit()
    await reopened.settle()

    expect(day(reopened)?.totalSeconds).toBe(60)
  })

  it('drops a long sleep even without a startup event', async () => {
    const { worker } = await browsing()
    await worker.run(60)
    vi.setSystemTime(Date.now() + 3600_000)
    await worker.alarm()
    await worker.run(30)

    expect(day(worker)?.totalSeconds).toBe(90)
  })

  it('keeps a late alarm that is within the limit', async () => {
    const { worker } = await browsing()
    vi.setSystemTime(Date.now() + 80_000)
    await worker.alarm()

    expect(day(worker)?.totalSeconds).toBe(80)
  })
})

describe('visits', () => {
  it('counts one visit across five app switches', async () => {
    const { worker } = await browsing()
    for (let i = 0; i < 5; i += 1) {
      await worker.run(30)
      await worker.focus(false)
      await worker.run(30)
      await worker.focus(true)
    }

    expect(day(worker)?.domains['github.com'].visits).toBe(1)
  })

  it('counts again after a five-minute break', async () => {
    const { worker } = await browsing()
    await worker.run(30)
    await worker.focus(false)
    await worker.run(300)
    await worker.focus(true)

    expect(day(worker)?.domains['github.com'].visits).toBe(2)
  })

  it('counts again after switching to another site and back', async () => {
    const { worker, tab } = await browsing()
    await worker.run(30)
    await worker.switchTo(worker.openTab('https://example.com'))
    await worker.run(30)
    await worker.switchTo(tab)

    expect(day(worker)?.domains['github.com'].visits).toBe(2)
  })

  it('splits time at midnight and gives the new day a visit', async () => {
    vi.setSystemTime(new Date(2026, 2, 10, 23, 59, 0))
    const { worker } = await browsing()
    await worker.run(120)

    expect(day(worker)?.totalSeconds).toBe(60)
    expect(day(worker, '2026-03-11')?.totalSeconds).toBe(60)
    expect(day(worker, '2026-03-11')?.domains['github.com'].visits).toBe(1)
  })
})

describe('watching', () => {
  it('keeps counting through idle while the active tab plays sound', async () => {
    const { worker, tab } = await browsing('https://youtube.com/watch')
    tab.audible = true
    await worker.idle('idle')
    await worker.run(600)

    expect(day(worker)?.totalSeconds).toBe(600)
  })

  it('stops when the screen locks', async () => {
    const { worker, tab } = await browsing('https://youtube.com/watch')
    tab.audible = true
    await worker.run(60)
    await worker.idle('locked')
    await worker.run(600)

    expect(day(worker)?.totalSeconds).toBe(60)
    expect(day(worker)?.listening).toBeUndefined()
  })

  it('stops at idle when the setting is off', async () => {
    const { worker, tab } = await browsing('https://youtube.com/watch')
    tab.audible = true
    await worker.send({ type: 'UPDATE_SETTINGS', settings: { trackWatching: false } })
    await worker.run(60)
    await worker.idle('idle')
    await worker.run(600)

    expect(day(worker)?.totalSeconds).toBe(60)
  })

  it('does not treat a muted tab as playing', async () => {
    const { worker, tab } = await browsing('https://youtube.com/watch')
    tab.audible = true
    tab.muted = true
    await worker.run(60)
    await worker.idle('idle')
    await worker.run(600)

    expect(day(worker)?.totalSeconds).toBe(60)
  })
})

describe('listening', () => {
  it('stores background sound apart from active time, counted once', async () => {
    const worker = await startWorker()
    worker.openTab('https://music.example.com', { audible: true })
    worker.openTab('https://radio.example.org', { audible: true })
    const work = worker.openTab('https://github.com')
    await worker.switchTo(work)
    await worker.run(120)

    expect(day(worker)?.totalSeconds).toBe(120)
    expect(day(worker)?.listening?.totalSeconds).toBe(120)
    expect(day(worker)?.listening?.domains).toEqual({ 'music.example.com': 120 })
    expect(day(worker)?.domains['music.example.com']).toBeUndefined()
  })

  it('reacts to a tab starting and stopping sound', async () => {
    const worker = await startWorker()
    const music = worker.openTab('https://music.example.com')
    await worker.switchTo(worker.openTab('https://github.com'))

    music.audible = true
    worker.events.updated.emit(music.id, { audible: true }, { active: false })
    await worker.settle()
    await worker.run(60)
    music.audible = false
    worker.events.updated.emit(music.id, { audible: false }, { active: false })
    await worker.settle()
    await worker.run(60)

    expect(day(worker)?.listening?.totalSeconds).toBe(60)
  })

  it('records nothing when the setting is off', async () => {
    const worker = await startWorker()
    await worker.send({ type: 'UPDATE_SETTINGS', settings: { trackListening: false } })
    worker.openTab('https://music.example.com', { audible: true })
    await worker.switchTo(worker.openTab('https://github.com'))
    await worker.run(60)

    expect(day(worker)?.listening).toBeUndefined()
  })
})

describe('backups', () => {
  it('imports an old backup and keeps listening data on merge', async () => {
    const worker = await startWorker()
    const record = {
      date: '2026-03-01',
      totalSeconds: 10,
      domains: { 'a.com': { domain: 'a.com', seconds: 10, visits: 1, lastVisited: 1 } },
    }
    await worker.send({ type: 'IMPORT_DATA', dailyRecords: { '2026-03-01': record } })
    expect(day(worker, '2026-03-01')?.listening).toBeUndefined()

    const listening = { totalSeconds: 30, domains: { 'b.com': 30 } }
    await worker.send({
      type: 'IMPORT_DATA',
      dailyRecords: { '2026-03-01': { ...record, listening } },
    })
    await worker.send({ type: 'IMPORT_DATA', dailyRecords: { '2026-03-01': record } })

    expect(day(worker, '2026-03-01')?.listening).toEqual(listening)
    expect(day(worker, '2026-03-01')?.totalSeconds).toBe(10)
  })
})
