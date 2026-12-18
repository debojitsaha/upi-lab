import path from 'node:path'

import { loadSql } from '@/lib/sql'

const mWasmPath = path.resolve(import.meta.dirname, '../node_modules/sql.js/dist/sql-wasm.wasm')

export const loadEngine = () => loadSql(() => mWasmPath)
