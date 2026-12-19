import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { parseNarration } from '@/lib/parse'

import fixture from './fixtures/parse.json'

const mCases = z
  .array(z.object({ narration: z.string(), ok: z.boolean(), txn: z.record(z.string(), z.unknown()).optional() }))
  .parse(fixture)

describe('parseNarration matches the Python parser', () => {
  it.each(mCases.filter((item) => item.ok))('parses $narration', ({ narration, txn }) => {
    expect(parseNarration(narration)).toEqual(txn)
  })

  it.each(mCases.filter((item) => !item.ok))('rejects $narration', ({ narration }) => {
    expect(() => parseNarration(narration)).toThrow()
  })
})
