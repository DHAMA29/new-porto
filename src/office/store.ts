import { create } from 'zustand'
import type { CharacterId } from './constants'

export interface Bubble {
  text: string
  until: number // timestamp ms
}

export interface FeedItem {
  id: number
  time: string
  text: string
}

export type ViewKey = 'free' | 'overview' | 'meeting' | 'ps5' | 'manager' | 'server' | 'top'
export type LightMode = 'auto' | 'day' | 'night'

export interface FocusTarget {
  kind: 'char' | 'robot' | 'cat'
  id?: CharacterId
}

interface OfficeState {
  lightMode: LightMode
  autoRotate: boolean
  resetKey: number
  apiKey: string
  provider: string
  apiSaved: boolean
  statuses: Record<CharacterId, string>
  bubbles: Partial<Record<CharacterId, Bubble>>
  feed: FeedItem[]
  wallClock: string
  robotStatus: string
  focus: FocusTarget | null
  view: ViewKey
  viewKey: number // naik tiap kali view dipilih → trigger animasi kamera
  adminOpen: boolean     // dialog sandi manager terbuka
  adminUnlocked: boolean // panel API terbuka setelah sandi benar
  openAdmin: () => void
  closeAdmin: () => void
  unlockAdmin: () => void
  setLightMode: (m: LightMode) => void
  setAutoRotate: (v: boolean) => void
  resetCamera: () => void
  setView: (v: ViewKey) => void
  setFocus: (f: FocusTarget) => void
  clearFocus: () => void
  loadFromStorage: () => void
  saveApiKey: (provider: string, key: string) => void
  clearApiKey: () => void
  setStatus: (id: CharacterId, text: string) => void
  say: (id: CharacterId, text: string) => void
  pushFeed: (text: string, time?: string) => void
  setWallClock: (t: string) => void
  setRobotStatus: (s: string) => void
}

const STORAGE_KEY = 'ai-office-credentials'

let feedId = 1

export const useOfficeStore = create<OfficeState>((set) => ({
  lightMode: 'auto',
  autoRotate: false,
  resetKey: 0,
  apiKey: '',
  provider: 'z.ai',
  apiSaved: false,
  statuses: {
    dhama: 'Bersiap...',
    claude: 'Bersiap...',
    zai: 'Bersiap...',
    chatgpt: 'Bersiap...',
  },
  bubbles: {},
  feed: [],
  wallClock: '--:--',
  robotStatus: 'Memuat...',
  focus: null,
  view: 'free',
  viewKey: 0,
  adminOpen: false,
  adminUnlocked: false,
  openAdmin: () => set((s) => (s.adminUnlocked ? s : { adminOpen: true })),
  closeAdmin: () => set({ adminOpen: false }),
  unlockAdmin: () => set({ adminUnlocked: true, adminOpen: false }),
  setLightMode: (m) => set({ lightMode: m }),
  setAutoRotate: (v) => set({ autoRotate: v }),
  resetCamera: () => set((s) => ({ resetKey: s.resetKey + 1, autoRotate: true, focus: null, view: 'free' })),
  setView: (v) => set((s) => ({ view: v, viewKey: s.viewKey + 1, focus: null })),
  setFocus: (f) => set({ focus: f, autoRotate: false, view: 'free' }),
  clearFocus: () => set({ focus: null }),
  loadFromStorage: () => {
    if (typeof window === 'undefined') return
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const data = JSON.parse(raw) as { apiKey?: string; provider?: string }
      if (data.apiKey) set({ apiKey: data.apiKey, provider: data.provider ?? 'z.ai', apiSaved: true })
    } catch {
      // abaikan korup
    }
  },
  saveApiKey: (provider, key) => {
    set({ provider, apiKey: key, apiSaved: key.length > 0 })
    if (typeof window === 'undefined') return
    if (key.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ provider, apiKey: key }))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  },
  clearApiKey: () => {
    set({ apiKey: '', apiSaved: false })
    if (typeof window === 'undefined') return
    localStorage.removeItem(STORAGE_KEY)
  },
  setStatus: (id, text) =>
    set((s) => (s.statuses[id] === text ? s : { statuses: { ...s.statuses, [id]: text } })),
  say: (id, text) =>
    set((s) => ({ bubbles: { ...s.bubbles, [id]: { text, until: Date.now() + 4200 } } })),
  pushFeed: (text, time) =>
    set((s) => ({
      feed: [{ id: feedId++, time: time ?? s.wallClock, text }, ...s.feed].slice(0, 9),
    })),
  setWallClock: (t) => set((s) => (s.wallClock === t ? s : { wallClock: t })),
  setRobotStatus: (s2) => set((s) => (s.robotStatus === s2 ? s : { robotStatus: s2 })),
}))

export function getStore() {
  return useOfficeStore.getState
}
