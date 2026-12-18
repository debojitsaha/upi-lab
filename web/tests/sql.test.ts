import { beforeAll, describe, expect, it } from 'vitest'

import { mLedger, mQuestions } from '@/lib/data'
import { SqlError, runSql } from '@/lib/sql'

import { loadEngine } from './engine'

beforeAll(async () => {
  await loadEngine()
})

describe('runSql guard', () => {
  it.each([
    'INSERT INTO ledger (id) VALUES (1)',
    'UPDATE ledger SET amount = 0',
    'DELETE FROM ledger',
    'DROP TABLE ledger',
    'PRAGMA query_only = OFF',
    "ATTACH DATABASE ':memory:' AS other",
    'SELECT 1; SELECT 2',
    'SELECT * FROM ledger; DELETE FROM ledger',
  ])('refuses %s', async (sql) => {
    await expect(runSql(mLedger, sql)).rejects.toBeInstanceOf(SqlError)
  })

  it('names the reason for a second statement', async () => {
    await expect(runSql(mLedger, 'SELECT 1; SELECT 2')).rejects.toThrow('only one statement may run')
  })

  it('accepts a trailing semicolon', async () => {
    expect(await runSql(mLedger, 'SELECT COUNT(*) FROM ledger;')).toEqual([[293]])
  })

  it('accepts WITH', async () => {
    const sql = "WITH spent AS (SELECT amount FROM ledger WHERE direction = 'debit') SELECT COUNT(*) > 0 FROM spent"
    expect(await runSql(mLedger, sql)).toEqual([[1]])
  })

  it('blocks writes that start with WITH', async () => {
    const sql = 'WITH doomed AS (SELECT id FROM ledger) DELETE FROM ledger WHERE id IN (SELECT id FROM doomed)'
    await expect(runSql(mLedger, sql)).rejects.toThrow('query failed: attempt to write a readonly database')
  })

  it('turns sqlite errors into a refused query', async () => {
    await expect(runSql(mLedger, 'SELECT nope FROM ledger')).rejects.toThrow('query failed: no such column: nope')
  })

  it('opens a fresh database for every call', async () => {
    await expect(runSql(mLedger, 'WITH x AS (SELECT 1) DELETE FROM ledger')).rejects.toBeInstanceOf(SqlError)
    expect(await runSql(mLedger, 'SELECT COUNT(*) FROM ledger')).toEqual([[293]])
  })
})

describe('runSql on the real ledger', () => {
  it.each(mQuestions.map((question) => [question.id, question] as const))(
    '%s returns the expected answer',
    async (_id, question) => {
      const rows = await runSql(mLedger, question.sql)
      expect(rows[0][0]).toEqual(question.answer)
    },
  )
})
