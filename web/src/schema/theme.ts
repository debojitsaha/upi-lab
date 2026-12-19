import { z } from 'zod'

export const ThemeSchema = z.enum(['system', 'light', 'dark'])
export type Theme = z.infer<typeof ThemeSchema>

export const ResolvedThemeSchema = z.enum(['light', 'dark'])
export type ResolvedTheme = z.infer<typeof ResolvedThemeSchema>
