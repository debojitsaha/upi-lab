import { useEffect } from 'react'

import { useThemeStore } from '@/stores/theme'
import { applyTheme, mDarkQuery, resolveTheme } from '@/lib/theme'

export const useThemeSync = () => {
  const theme = useThemeStore((state) => state.theme)

  useEffect(() => {
    const query = window.matchMedia(mDarkQuery)
    const sync = () => applyTheme(resolveTheme(theme, query.matches))
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [theme])
}
