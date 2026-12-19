import { z } from 'zod'

export const VerdictSchema = z.enum(['pass', 'fail', 'abstain'])

export const CellSchema = z.union([z.number(), z.string()]).nullable()

export const AskDataSchema = z.object({
  answer: z.string(),
  value: z.union([z.number(), z.string()]).nullable(),
  verdict: VerdictSchema.nullable(),
  sql: z.string(),
  judge_reasons: z.array(z.string()),
  attempts: z.number().int(),
})

export const AskRequestSchema = z.object({
  question: z.string().trim().min(1),
})

export const ProviderSchema = z.enum(['openai', 'anthropic', 'ollama'])

export const TemperatureSchema = z.number().min(0).max(2)

export const KeySettingsSchema = z
  .object({
    provider: ProviderSchema,
    apiKey: z.string().trim(),
    model: z.string().trim().min(1),
    temperature: TemperatureSchema,
    ollamaUrl: z.url(),
  })
  .refine((settings) => settings.provider === 'ollama' || settings.apiKey.length > 0, {
    message: 'Add your API key first.',
    path: ['apiKey'],
  })

export const SqlDraftSchema = z.object({
  sql: z
    .string()
    .describe('one read-only SQLite SELECT (or WITH ... SELECT) whose first row and column is the answer'),
})

export const AnswerDraftSchema = z.object({
  answer: z.string().describe('a short answer that uses only numbers from the query result'),
  value: z
    .union([z.number(), z.string()])
    .describe('the final value: a bare number with no currency sign or commas, or a name'),
})

export const JudgeStateSchema = z.object({
  question: z.string(),
  sql: z.string(),
  rows: z.array(z.array(CellSchema)),
  error: z.string().nullable(),
  answer: z.string(),
  value: AskDataSchema.shape.value,
  verdict: VerdictSchema.nullable(),
  reasons: z.array(z.string()),
  attempts: z.number().int(),
})

export const JudgeStepSchema = z.enum(['writing', 'checking'])

export type Verdict = z.infer<typeof VerdictSchema>
export type Cell = z.infer<typeof CellSchema>
export type AskData = z.infer<typeof AskDataSchema>
export type AskRequest = z.infer<typeof AskRequestSchema>
export type Provider = z.infer<typeof ProviderSchema>
export type KeySettings = z.infer<typeof KeySettingsSchema>
export type SqlDraft = z.infer<typeof SqlDraftSchema>
export type AnswerDraft = z.infer<typeof AnswerDraftSchema>
export type JudgeState = z.infer<typeof JudgeStateSchema>
export type JudgeStep = z.infer<typeof JudgeStepSchema>
