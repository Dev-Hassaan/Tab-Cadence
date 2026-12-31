import { vi } from 'vitest'
import { createFakeChrome, FakeCanvas, type FakeTab } from './fakeChrome'

/** Loads a fresh copy of the service worker against a fake `chrome` and clock. */
export async function startWorker(store: Record<string, unknown> = {}) {
  const fake = createFakeChrome(store)
  vi.stubGlobal('chrome', fake.chrome)
  vi.stubGlobal('OffscreenCanvas', FakeCanvas)
  vi.stubGlobal('createImageBitmap', async () => ({}))
  vi.stubGlobal('fetch', async () => ({ blob: async () => ({}) }))
  vi.resetModules()
  await import('../src/background/service-worker')

  const settle = () => vi.advanceTimersByTimeAsync(0)
  await settle()

  return {
    ...fake,
    settle,
    openTab(url: string, extra: Partial<FakeTab> = {}) {
      for (const tab of fake.state.tabs) tab.active = false
      const tab = { id: fake.state.tabs.length + 1, windowId: 1, url, active: true, ...extra }
      fake.state.tabs.push(tab)
      return tab
    },
    async switchTo(tab: FakeTab) {
      for (const other of fake.state.tabs) other.active = other === tab
      fake.events.activated.emit({ tabId: tab.id })
      await settle()
    },
    async focus(focused: boolean) {
      fake.state.focused = focused
      fake.events.focus.emit(focused ? 1 : -1)
      await settle()
    },
    async idle(value: 'active' | 'idle' | 'locked') {
      fake.state.idle = value
      fake.events.idle.emit(value)
      await settle()
    },
    async alarm() {
      fake.events.alarm.emit({ name: 'tab-cadence-flush' })
      await settle()
    },
    /** Lets time pass with the 30-second flush alarm firing as it would in Chrome. */
    async run(seconds: number) {
      for (let left = seconds; left > 0; left -= 30) {
        await vi.advanceTimersByTimeAsync(Math.min(left, 30) * 1000)
        fake.events.alarm.emit({ name: 'tab-cadence-flush' })
        await settle()
      }
    },
    async send<T>(message: unknown): Promise<T> {
      let response: unknown
      fake.events.message.emit(message, {}, (value: unknown) => {
        response = value
      })
      await settle()
      return response as T
    },
  }
}

export type Worker = Awaited<ReturnType<typeof startWorker>>
