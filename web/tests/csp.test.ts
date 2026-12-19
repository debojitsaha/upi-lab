import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

const mWeb = path.resolve(import.meta.dirname, '..')
const mHtml = readFileSync(path.join(mWeb, 'index.html'), 'utf8')
const mToml = readFileSync(path.join(mWeb, '../netlify.toml'), 'utf8')
const mPolicy = mToml.match(/Content-Security-Policy = "([^"]+)"/)?.[1] ?? ''

describe('content security policy', () => {
  it('allows the inline theme script by its hash', () => {
    const inline = [...mHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1] ?? '')
    expect(inline).toHaveLength(1)
    const hash = createHash('sha256').update(inline[0] ?? '').digest('base64')
    expect(mPolicy).toContain(`'sha256-${hash}'`)
  })

  it('lets the page reach only itself, the model APIs and a local Ollama', () => {
    const connect = mPolicy.split(';').find((part) => part.trim().startsWith('connect-src'))
    expect(connect?.trim().split(/\s+/).slice(1)).toEqual([
      "'self'",
      'https://api.openai.com',
      'https://api.anthropic.com',
      'http://localhost:*',
      'http://127.0.0.1:*',
    ])
  })
})
