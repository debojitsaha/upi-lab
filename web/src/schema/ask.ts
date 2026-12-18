import { z } from 'zod'

export const VerdictSchema = z.enum(['pass', 'fail', 'abstain'])

export const AskDataSchema = z.object({
  answer: z.string(),
  value: z.union([z.number(), z.string()]).nullable(),
  verdict: VerdictSchema.nullable(),
  sql: z.string(),
  judge_reasons: z.array(z.string()),
  attempts: z.number().int(),
})

export const AskResponseSchema = z.object({
  success: z.boolean(),
  data: AskDataSchema.nullable(),
  message: z.string(),
  trace_id: z.string(),
  timestamp: z.string(),
})

export const AskRequestSchema = z.object({
  question: z.string().trim().min(1),
})

export type Verdict = z.infer<typeof VerdictSchema>
export type AskData = z.infer<typeof AskDataSchema>
export type AskRequest = z.infer<typeof AskRequestSchema>
