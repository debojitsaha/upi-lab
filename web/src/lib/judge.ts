import { Annotation, END, START, StateGraph } from '@langchain/langgraph/web'

import {
  type AskData,
  type Cell,
  type JudgeState,
  type JudgeStep,
  AnswerDraftSchema,
  JudgeStateSchema,
  SqlDraftSchema,
} from '@/schema/ask'
import { type Transaction, CategorySchema } from '@/schema/ledger'
import { repr, sameValue, ungrounded } from '@/lib/check'
import { SqlError, runSql } from '@/lib/sql'

type Turn = ['system' | 'human', string]
type Update = Partial<JudgeState>

export type JudgeModel = {
  withStructuredOutput: (
    schema: typeof SqlDraftSchema | typeof AnswerDraftSchema,
    config: { name: string },
  ) => { invoke: (turns: Turn[]) => Promise<unknown> }
}

export const mMaxAttempts = 2
export const mAbstainMessage = "I couldn't verify this answer, so I'm not giving one."
const mSqlPrompt =
  "You turn a question about the user's UPI transactions into one read-only SQLite query. " +
  'Write a single SELECT (WITH ... SELECT is fine) whose first row and first column is the answer.'
const mAuditPrompt =
  "You audit answers about the user's UPI transactions by computing them yourself. " +
  'Write a single read-only SQLite SELECT (WITH ... SELECT is fine) whose first row and first column is the answer.'
const mAnswerPrompt =
  "Answer the user's money question in one or two short sentences. Amounts are in rupees (₹). " +
  'Use only numbers that appear in the query result; do not add counts, dates or totals it does not contain. ' +
  'Also give the final value: the bare number, or the name, exactly as the result has it.'

const last = <T>(fallback: () => T) =>
  Annotation<T>({ reducer: (_previous: T, next: T) => next, default: fallback })

const mJudgeState = Annotation.Root({
  question: last<JudgeState['question']>(() => ''),
  sql: last<JudgeState['sql']>(() => ''),
  rows: last<JudgeState['rows']>(() => []),
  error: last<JudgeState['error']>(() => null),
  answer: last<JudgeState['answer']>(() => ''),
  value: last<JudgeState['value']>(() => null),
  verdict: last<JudgeState['verdict']>(() => null),
  reasons: last<JudgeState['reasons']>(() => []),
  attempts: last<JudgeState['attempts']>(() => 0),
})

const sorted = (values: (string | null)[]) =>
  [...new Set(values.flatMap((value) => (value ? [value] : [])))].sort()

const formatRows = (rows: Cell[][]) => `[${rows.map((row) => `[${row.map(repr).join(', ')}]`).join(', ')}]`

const describeSchema = (rows: Transaction[]) =>
  [
    'SQLite table `ledger`, one row per UPI transaction:',
    '- id TEXT',
    '- date TEXT, ISO YYYY-MM-DD',
    '- amount INTEGER, whole rupees, always positive',
    "- direction TEXT, 'debit' (money out) or 'credit' (money in)",
    `- bank TEXT, one of: ${sorted(rows.map((row) => row.bank)).join(', ')}`,
    '- narration TEXT, the raw bank statement line',
    `- merchant TEXT or NULL, one of: ${sorted(rows.map((row) => row.merchant)).join(', ')}`,
    `- person TEXT or NULL, the person paid or paid by, one of: ${sorted(rows.map((row) => row.person)).join(', ')}`,
    `- category TEXT, one of: ${CategorySchema.options.join(', ')}`,
  ].join('\n')

const stepAfter = (node: string, update: Update): JudgeStep | null => {
  if (node === 'respond') return 'checking'
  return node === 'judge' && update.verdict === 'fail' ? 'writing' : null
}

const tryRunSql = async (rows: Transaction[], sql: string) => {
  try {
    return { result: await runSql(rows, sql), error: null }
  } catch (error) {
    if (!(error instanceof SqlError)) throw error
    return { result: [], error: error.message }
  }
}

export const buildJudge = (model: JudgeModel, rows: Transaction[]) => {
  const schema = describeSchema(rows)
  const writeSql = model.withStructuredOutput(SqlDraftSchema, { name: 'SqlDraft' })
  const writeAnswer = model.withStructuredOutput(AnswerDraftSchema, { name: 'AnswerDraft' })

  const respond = async (state: JudgeState): Promise<Update> => {
    let prompt = state.question
    if (state.reasons.length > 0) {
      const failures = state.reasons.map((reason) => `- ${reason}`).join('\n')
      prompt += `\n\nA previous attempt ran:\n${state.sql}\nand failed verification:\n${failures}\nFix it.`
    }
    const draft = SqlDraftSchema.parse(
      await writeSql.invoke([
        ['system', `${mSqlPrompt}\n\n${schema}`],
        ['human', prompt],
      ]),
    )
    const attempt = { sql: draft.sql, attempts: state.attempts + 1 }
    const { result, error } = await tryRunSql(rows, draft.sql)
    if (error !== null) {
      return { ...attempt, rows: [], error, answer: '', value: null }
    }
    const said = AnswerDraftSchema.parse(
      await writeAnswer.invoke([
        ['system', mAnswerPrompt],
        ['human', `Question: ${state.question}\nSQL: ${draft.sql}\nResult rows: ${formatRows(result)}`],
      ]),
    )
    return { ...attempt, rows: result, error: null, answer: said.answer, value: said.value }
  }

  const judge = async (state: JudgeState): Promise<Update> => {
    if (state.error !== null) {
      return { verdict: 'fail', reasons: [`the answer's query was refused: ${state.error}`] }
    }
    const reasons = ungrounded(state.answer, state.question, state.rows).map(
      (number) => `${number} in the answer is not in the query result`,
    )
    const draft = SqlDraftSchema.parse(
      await writeSql.invoke([
        ['system', `${mAuditPrompt}\n\n${schema}`],
        ['human', state.question],
      ]),
    )
    const { result, error } = await tryRunSql(rows, draft.sql)
    if (error !== null) {
      reasons.push(`the independent query was refused: ${error}`)
    } else {
      const other = result.length > 0 ? result[0][0] : null
      if (!sameValue(state.value, other)) {
        reasons.push(`an independent query got ${repr(other)} but the answer says ${repr(state.value)}`)
      }
    }
    return { verdict: reasons.length > 0 ? 'fail' : 'pass', reasons }
  }

  const abstain = async (): Promise<Update> => ({ verdict: 'abstain', answer: mAbstainMessage, value: null })

  const route = (state: JudgeState) => {
    if (state.verdict === 'pass') return END
    return state.attempts < mMaxAttempts ? 'respond' : 'abstain'
  }

  return new StateGraph(mJudgeState)
    .addNode('respond', respond)
    .addNode('judge', judge)
    .addNode('abstain', abstain)
    .addEdge(START, 'respond')
    .addEdge('respond', 'judge')
    .addConditionalEdges('judge', route, ['respond', 'abstain', END])
    .addEdge('abstain', END)
    .compile()
}

export type Judge = ReturnType<typeof buildJudge>

export const ask = async (graph: Judge, question: string, onStep?: (step: JudgeStep) => void): Promise<AskData> => {
  let state: JudgeState | null = null
  const stream = await graph.stream({ question }, { streamMode: ['updates', 'values'] })
  for await (const [mode, chunk] of stream) {
    if (mode === 'values') {
      state = JudgeStateSchema.parse(chunk)
      continue
    }
    for (const [node, update] of Object.entries(chunk)) {
      const step = stepAfter(node, update)
      if (step !== null) onStep?.(step)
    }
  }
  if (state === null) throw new Error('The judge finished without a result')
  return {
    answer: state.answer,
    value: state.value,
    verdict: state.verdict,
    sql: state.sql,
    judge_reasons: state.reasons,
    attempts: state.attempts,
  }
}
