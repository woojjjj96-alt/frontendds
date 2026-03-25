import { create } from 'zustand'

interface GuideStore {
  active: boolean
  hydrated: boolean
  hydrate: () => void
  toggle: () => void
  dismiss: () => void
}

export const useGuideStore = create<GuideStore>((set) => ({
  active: false,
  hydrated: false,
  hydrate: () => {
    if (typeof window === 'undefined') return
    const dismissed = localStorage.getItem('guide-dismissed')
    set({ active: !dismissed, hydrated: true })
  },
  toggle: () =>
    set((s) => {
      const next = !s.active
      if (!next) localStorage.setItem('guide-dismissed', '1')
      else localStorage.removeItem('guide-dismissed')
      return { active: next }
    }),
  dismiss: () => {
    localStorage.setItem('guide-dismissed', '1')
    set({ active: false })
  },
}))
