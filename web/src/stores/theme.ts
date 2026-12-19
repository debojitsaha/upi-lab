import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

import { type Theme } from '@/schema/theme'
import { mThemeStorageKey, parseStoredTheme } from '@/lib/theme'

type ThemeStore = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const readStored = (): Theme => {
  try {
    return parseStoredTheme(localStorage.getItem(mThemeStorageKey))
  } catch {
    return 'system'
  }
}

export const useThemeStore = create<ThemeStore>()(
  immer((set) => ({
    theme: readStored(),
    setTheme: (theme) => {
      try {
        localStorage.setItem(mThemeStorageKey, theme)
      } catch (error) {
        console.warn('Could not save the theme', error)
      }
      set((state) => {
        state.theme = theme
      })
    },
  })),
)
