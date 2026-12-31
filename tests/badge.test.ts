import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startWorker, type Worker } from './harness'

const BLUE = '#1a73e8'
const ORANGE = '#c75f00'
const GREY = '#5f6368'
const RED = '#b3261e'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 5, 10, 1, 0, 0))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const set = (worker: Worker, settings: object) =>
  worker.send({ type: 'UPDATE_SETTINGS', settings })

/** A worker tracking youtube.com with the badge turned on. */
async function tracking(settings: object = {}) {
  const worker = await startWorker()
  const tab = worker.openTab('https://youtube.com/watch')
  await worker.switchTo(tab)
  await set(worker, { showTimeBadge: true, ...settings })
  return worker
}

describe('toolbar badge', () => {
  it('shows nothing until it is turned on, and clears when turned off', async () => {
    const worker = await startWorker()
    await worker.switchTo(worker.openTab('https://youtube.com/watch'))
    await worker.run(90)
    expect(worker.state.badge).toBe('')

    await set(worker, { showTimeBadge: true })
    expect(worker.state.badge).toBe('1m')
    await set(worker, { showTimeBadge: false })
    expect(worker.state.badge).toBe('')
  })

  it('shows a pause the user chose even with the time turned off', async () => {
    const worker = await startWorker()
    await worker.switchTo(worker.openTab('https://youtube.com/watch'))

    await set(worker, { isTrackingPaused: true })
    expect([worker.state.mark, worker.state.markColor]).toEqual(['pause', GREY])
    await set(worker, { isTrackingPaused: false })
    expect(worker.state.mark).toBe('')
  })

  it('marks an excluded site even with the time turned off', async () => {
    const worker = await startWorker()
    await set(worker, { excludedDomains: ['youtube.com'] })

    await worker.switchTo(worker.openTab('https://m.youtube.com/watch'))
    expect(worker.state.mark).toBe('pause')
    await worker.switchTo(worker.openTab('https://github.com/'))
    expect(worker.state.mark).toBe('')
  })

  it.each([
    [30, '<1m'],
    [12 * 60, '12m'],
    [60 * 60, '1h'],
    [65 * 60, '1h05'],
    [84 * 60, '1h24'],
    [23 * 3600 + 30 * 60, '23h'],
  ])('writes %i seconds as %s', async (seconds, text) => {
    const stats = { domain: 'youtube.com', seconds, visits: 1, lastVisited: Date.now() }
    const worker = await startWorker({
      dailyRecords: {
        '2026-06-10': { date: '2026-06-10', totalSeconds: seconds, domains: { 'youtube.com': stats } },
      },
    })
    await worker.switchTo(worker.openTab('https://youtube.com/'))
    await set(worker, { showTimeBadge: true })
    expect(worker.state.badge).toBe(text)
    expect(worker.state.badgeColor).toBe(BLUE)
  })

  it('shows the pause mark whenever nothing is tracked', async () => {
    const worker = await tracking()
    for (const stop of [
      () => worker.idle('locked'),
      () => worker.focus(false),
      () => worker.switchTo(worker.openTab('chrome://extensions')),
      () => set(worker, { isTrackingPaused: true }),
    ]) {
      await stop()
      expect([worker.state.mark, worker.state.markColor]).toEqual(['pause', GREY])
      expect(worker.state.badge).toBe('')
    }
  })

  it('turns orange over the daily budget and says why', async () => {
    const worker = await tracking({ dailyBudgetMinutes: 1 })
    await worker.run(90)
    expect(worker.state.badgeColor).toBe(ORANGE)
    expect(worker.state.title).toBe('youtube.com: 1m · daily budget passed')

    await set(worker, { rewardsEnabled: false })
    expect(worker.state.badgeColor).toBe(BLUE)
  })

  it('turns orange over a site limit, counting subdomains', async () => {
    const worker = await tracking({ siteLimits: { 'youtube.com': 1 } })
    await worker.switchTo(worker.openTab('https://m.youtube.com/'))
    await worker.run(90)
    expect(worker.state.badgeColor).toBe(ORANGE)
    expect(worker.state.title).toContain('site limit passed')
  })

  it('keeps the save warning over everything, even after a restart', async () => {
    const worker = await tracking()
    worker.state.failWrites = true
    await worker.run(30)
    expect([worker.state.badge, worker.state.badgeColor]).toEqual(['!', RED])

    // A restarted worker has no memory of the failure, only what Chrome kept.
    const { refreshBadge } = await import('../src/background/badge')
    worker.state.badge = ''
    await refreshBadge()
    expect(worker.state.badge).toBe('!')

    worker.state.failWrites = false
    await worker.run(30)
    expect(worker.state.badge).toBe('1m')
  })

  it('shows the current site again straight after history is cleared', async () => {
    const worker = await tracking()
    await worker.run(120)
    await worker.send({ type: 'CLEAR_HISTORY' })
    expect(worker.state.badge).toBe('<1m')
  })
})
