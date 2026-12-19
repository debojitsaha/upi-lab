import { type ReactNode } from 'react'
import { DesktopIcon, MoonIcon, SunIcon } from '@phosphor-icons/react'

import { Segmented } from '@/components/ui/segmented'

import { useThemeStore } from '@/stores/theme'
import { type Theme } from '@/schema/theme'

const mThemeOptions = [
  { value: 'system', label: 'System', icon: <DesktopIcon className="size-4.5" /> },
  { value: 'light', label: 'Light', icon: <SunIcon className="size-4.5" /> },
  { value: 'dark', label: 'Dark', icon: <MoonIcon className="size-4.5" /> },
] as const satisfies readonly { value: Theme; label: string; icon: ReactNode }[]

type ThemeSwitchProps = {
  compact?: boolean
}

export const ThemeSwitch = ({ compact = false }: ThemeSwitchProps) => {
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)

  return (
    <Segmented label="Appearance" value={theme} options={mThemeOptions} onChange={setTheme} hideLabels={compact} />
  )
}
