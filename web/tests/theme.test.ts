import { describe, expect, it } from 'vitest'

import { parseStoredTheme, resolveTheme } from '@/lib/theme'

describe('resolveTheme', () => {
  it('follows the system preference when set to system', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('ignores the system preference when set explicitly', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })
})

describe('parseStoredTheme', () => {
  it('keeps a valid stored value', () => {
    expect(parseStoredTheme('dark')).toBe('dark')
  })

  it('falls back to system for missing or unknown values', () => {
    expect(parseStoredTheme(null)).toBe('system')
    expect(parseStoredTheme('sepia')).toBe('system')
  })
})
