import { type ResolvedTheme, type Theme, ThemeSchema } from '@/schema/theme'

export const mThemeStorageKey = 'upi-lab-theme'
export const mDarkQuery = '(prefers-color-scheme: dark)'

export const resolveTheme = (theme: Theme, prefersDark: boolean): ResolvedTheme =>
  theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme

export const parseStoredTheme = (raw: string | null): Theme => {
  const parsed = ThemeSchema.safeParse(raw)
  return parsed.success ? parsed.data : 'system'
}

export const applyTheme = (resolved: ResolvedTheme) => {
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.style.colorScheme = resolved
}
