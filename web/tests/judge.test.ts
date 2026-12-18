import { beforeAll, describe, expect, it } from 'vitest'

import { type AnswerDraft, type SqlDraft } from '@/schema/ask'
import { mLedger } from '@/lib/data'
import { type JudgeModel, ask, buildJudge, mAbstainMessage } from '@/lib/judge'

import { loadEngine } from './engine'

const mQuestion = 'How much did I spend on food delivery in September 2026?'
const mAnswerSql =
  "SELECT SUM(amount) FROM ledger WHERE direction = 'debit' AND category = 'food_delivery' " +
  "AND substr(date, 1, 7) = '2026-09'"
const mAuditSql =
  "SELECT SUM(amount) FROM ledger WHERE category = 'food_delivery' AND direction = 'debit' " +
  "AND date LIKE '2026-09%'"
const mGrocerySql =
  "SELECT SUM(amount) FROM ledger WHERE category = 'groceries' AND direction = 'debit' " +
  "AND date LIKE '2026-09%'"
const mRight: AnswerDraft = { answer: 'You spent ₹10,386 on food delivery in September 2026.', value: 10386 }

const sql = (text: string): SqlDraft => ({ sql: text })

const scripted = (...script: (SqlDraft | AnswerDraft)[]) => {
  const prompts: string[] = []
  const model: JudgeModel = {
    withStructuredOutput: () => ({
      invoke: async (turns) => {
        prompts.push(turns.map(([, text]) => text).join('\n'))
        return script.shift()
      },
    }),
  }
  return { model, prompts }
}

const run = (model: JudgeModel) => ask(buildJudge(model, mLedger), mQuestion)

beforeAll(async () => {
  await loadEngine()
})

describe('judge graph', () => {
  it('passes a correct answer on the first try', async () => {
    const { model } = scripted(sql(mAnswerSql), mRight, sql(mAuditSql))
    expect(await run(model)).toEqual({
      answer: mRight.answer,
      value: 10386,
      verdict: 'pass',
      sql: mAnswerSql,
      judge_reasons: [],
      attempts: 1,
    })
  })

  it('fails a hallucinated number on grounding and passes the retry', async () => {
    const madeUp: AnswerDraft = {
      answer: 'You spent ₹10,386 on food delivery across 27 orders in September 2026.',
      value: 10386,
    }
    const { model, prompts } = scripted(
      sql(mAnswerSql),
      madeUp,
      sql(mAuditSql),
      sql(mAnswerSql),
      mRight,
      sql(mAuditSql),
    )
    const data = await run(model)
    expect([data.verdict, data.value, data.attempts, data.answer]).toEqual(['pass', 10386, 2, mRight.answer])
    expect(prompts[3]).toContain(
      `A previous attempt ran:\n${mAnswerSql}\nand failed verification:\n` +
        '- 27 in the answer is not in the query result\nFix it.',
    )
  })

  it('abstains when the independent query disagrees twice', async () => {
    const { model } = scripted(
      sql(mAnswerSql),
      mRight,
      sql(mGrocerySql),
      sql(mAnswerSql),
      mRight,
      sql(mGrocerySql),
    )
    const data = await run(model)
    expect([data.verdict, data.value, data.answer, data.attempts]).toEqual(['abstain', null, mAbstainMessage, 2])
    expect(data.judge_reasons).toEqual(['an independent query got 10821 but the answer says 10386'])
  })

  it('counts refused SQL as a judge fail', async () => {
    const { model } = scripted(sql('DELETE FROM ledger'), sql('SELECT 1; DROP TABLE ledger'))
    const data = await run(model)
    expect([data.verdict, data.value, data.attempts]).toEqual(['abstain', null, 2])
    expect(data.judge_reasons[0]).toMatch(/^the answer's query was refused: only one statement may run/)
  })

  it('reports a refused independent query', async () => {
    const { model, prompts } = scripted(
      sql(mAnswerSql),
      mRight,
      sql('DROP TABLE ledger'),
      sql(mAnswerSql),
      mRight,
      sql(mAuditSql),
    )
    const data = await run(model)
    expect([data.verdict, data.attempts]).toEqual(['pass', 2])
    expect(prompts[3]).toContain('- the independent query was refused: only a single SELECT or WITH ... SELECT may run')
  })

  it('reports each step while it runs', async () => {
    const steps: string[] = []
    const { model } = scripted(
      sql(mAnswerSql),
      mRight,
      sql(mGrocerySql),
      sql(mAnswerSql),
      mRight,
      sql(mAuditSql),
    )
    await ask(buildJudge(model, mLedger), mQuestion, (step) => steps.push(step))
    expect(steps).toEqual(['checking', 'writing', 'checking'])
  })
})
