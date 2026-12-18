import initSqlJs, { type SqlJsStatic, type SqlValue } from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'

import { type Cell } from '@/schema/ask'
import { type Transaction } from '@/schema/ledger'
import { repr } from '@/lib/check'

const mSelectPattern = /^\s*(select|with)\b/i
const mCreateTable =
  'CREATE TABLE ledger (id TEXT PRIMARY KEY, date TEXT, amount INTEGER, direction TEXT, bank TEXT, ' +
  'narration TEXT, merchant TEXT, person TEXT, category TEXT)'
const mInsertRow = 'INSERT INTO ledger VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
const mDecoder = new TextDecoder()

let mEngine: Promise<SqlJsStatic> | undefined

export class SqlError extends Error {
  override name = 'SqlError'
}

export const loadSql = async (locateFile: () => string = () => wasmUrl) => {
  mEngine ??= initSqlJs({ locateFile })
  try {
    return await mEngine
  } catch (error) {
    mEngine = undefined
    throw error
  }
}

const toCell = (value: SqlValue): Cell => (value instanceof Uint8Array ? mDecoder.decode(value) : value)

export const runSql = async (rows: Transaction[], sql: string): Promise<Cell[][]> => {
  const statement = sql.trim().replace(/;+$/, '').trim()
  if (!mSelectPattern.test(statement)) {
    throw new SqlError(`only a single SELECT or WITH ... SELECT may run, got: ${repr(sql)}`)
  }
  // conservative: a semicolon inside a string literal is refused too
  if (statement.includes(';')) {
    throw new SqlError(`only one statement may run, got: ${repr(sql)}`)
  }
  const engine = await loadSql()
  const db = new engine.Database()
  try {
    db.run(mCreateTable)
    const insert = db.prepare(mInsertRow)
    for (const row of rows) {
      insert.run([
        row.id,
        row.date,
        row.amount,
        row.direction,
        row.bank,
        row.narration,
        row.merchant,
        row.person,
        row.category,
      ])
    }
    insert.free()
    db.run('PRAGMA query_only = ON')
    try {
      const query = db.prepare(statement)
      const result: Cell[][] = []
      while (query.step()) result.push(query.get().map(toCell))
      query.free()
      return result
    } catch (error) {
      throw new SqlError(`query failed: ${error instanceof Error ? error.message : String(error)}: ${repr(sql)}`)
    }
  } finally {
    db.close()
  }
}
