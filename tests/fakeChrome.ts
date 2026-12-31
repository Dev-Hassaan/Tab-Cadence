import { vi } from 'vitest'

export interface FakeTab {
  id: number
  windowId: number
  url: string
  active: boolean
  audible?: boolean
  muted?: boolean
}

interface FakeImage {
  mark: string
  color: string
}

/** Enough of a canvas to tell what was drawn on the icon. */
export class FakeCanvas {
  getContext() {
    const image: FakeImage = { mark: '', color: '' }
    return {
      fillStyle: '',
      drawImage: () => {},
      beginPath: () => {},
      measureText: (text: string) => ({ width: text.length * 4 }),
      roundRect() {},
      fill() {
        image.color = this.fillStyle
      },
      fillRect: () => {
        image.mark = 'pause'
      },
      fillText: (text: string) => {
        image.mark = text
      },
      getImageData: () => image,
    }
  }
}

function createEvent() {
  const listeners: ((...args: unknown[]) => unknown)[] = []
  return {
    addListener: (listener: (...args: never[]) => unknown) => {
      listeners.push(listener as (...args: unknown[]) => unknown)
    },
    emit: (...args: unknown[]) => listeners.map((listener) => listener(...args)),
  }
}

export function createFakeChrome(store: Record<string, unknown> = {}) {
  const state = {
    idle: 'active' as 'active' | 'idle' | 'locked',
    focused: true,
    tabs: [] as FakeTab[],
    failWrites: false,
    session: {} as Record<string, unknown>,
    badge: '',
    badgeColor: '',
    /** What is drawn on the icon: the time, `pause`, or nothing for the plain icon. */
    mark: '',
    markColor: '',
    title: '',
  }

  const events = {
    installed: createEvent(),
    startup: createEvent(),
    activated: createEvent(),
    updated: createEvent(),
    removed: createEvent(),
    focus: createEvent(),
    connect: createEvent(),
    idle: createEvent(),
    alarm: createEvent(),
    message: createEvent(),
  }

  const toTab = (tab: FakeTab) => ({ ...tab, mutedInfo: { muted: Boolean(tab.muted) } })

  const chrome = {
    runtime: {
      id: 'test',
      getURL: (path: string) => path,
      onInstalled: events.installed,
      onStartup: events.startup,
      onConnect: events.connect,
      onMessage: events.message,
    },
    tabs: {
      onActivated: events.activated,
      onUpdated: events.updated,
      onRemoved: events.removed,
      query: async (query: { active?: boolean; windowId?: number; audible?: boolean }) =>
        state.tabs
          .filter(
            (tab) =>
              (query.active === undefined || tab.active === query.active) &&
              (query.windowId === undefined || tab.windowId === query.windowId) &&
              (query.audible === undefined || Boolean(tab.audible) === query.audible),
          )
          .map(toTab),
    },
    windows: {
      WINDOW_ID_NONE: -1,
      onFocusChanged: events.focus,
      getLastFocused: async () => ({ id: 1, focused: state.focused, state: 'normal' }),
    },
    idle: {
      onStateChanged: events.idle,
      queryState: async () => state.idle,
      setDetectionInterval: vi.fn(),
    },
    alarms: {
      onAlarm: events.alarm,
      get: async () => undefined,
      create: async () => {},
    },
    storage: {
      local: {
        QUOTA_BYTES: 10_485_760,
        get: async (keys: string[] | string | null) => {
          if (keys === null) return structuredClone(store)
          const list = Array.isArray(keys) ? keys : [keys]
          return structuredClone(
            Object.fromEntries(list.filter((key) => key in store).map((key) => [key, store[key]])),
          )
        },
        set: async (items: Record<string, unknown>) => {
          if (state.failWrites) throw new Error('QUOTA_BYTES quota exceeded')
          Object.assign(store, structuredClone(items))
        },
        remove: async (keys: string[] | string) => {
          for (const key of Array.isArray(keys) ? keys : [keys]) delete store[key]
        },
      },
      session: {
        get: async (key: string) =>
          structuredClone(key in state.session ? { [key]: state.session[key] } : {}),
        set: async (items: Record<string, unknown>) => {
          Object.assign(state.session, items)
        },
        remove: async (key: string) => {
          delete state.session[key]
        },
      },
    },
    action: {
      setBadgeText: async ({ text }: { text: string }) => {
        state.badge = text
      },
      setBadgeBackgroundColor: async ({ color }: { color: string }) => {
        state.badgeColor = color
      },
      setBadgeTextColor: async () => {},
      setIcon: async ({ imageData }: { imageData?: Record<number, FakeImage> }) => {
        state.mark = imageData?.[16].mark ?? ''
        state.markColor = imageData?.[16].color ?? ''
      },
      setTitle: async ({ title }: { title: string }) => {
        state.title = title
      },
    },
  }

  return { chrome, store, state, events }
}
