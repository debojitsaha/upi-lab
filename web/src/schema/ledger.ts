import { z } from 'zod'

export const DirectionSchema = z.enum(['debit', 'credit', 'unknown'])

export const BankSchema = z.enum([
  'hdfc',
  'sbi',
  'icici',
  'axis',
  'kotak',
  'yes',
  'idfc',
  'bob',
  'pnb',
  'federal',
  'indusind',
  'au',
])

export const CategorySchema = z.enum([
  'food_delivery',
  'groceries',
  'shopping',
  'transport',
  'fuel',
  'bills_utilities',
  'rent',
  'entertainment',
  'health',
  'travel',
  'education',
  'investments',
  'p2p_transfer',
  'salary',
  'refund',
  'other',
])

export const TrapSchema = z.enum([
  'alt_handle',
  'swiggy_instamart',
  'truncated_name',
  'shop_like_person',
  'gateway',
  'refund',
  'rent_to_person',
])

export const TransactionSchema = z.object({
  id: z.string(),
  date: z.iso.date(),
  amount: z.number().positive(),
  direction: DirectionSchema,
  bank: BankSchema,
  narration: z.string(),
  merchant: z.string().nullable(),
  person: z.string().nullable(),
  category: CategorySchema,
  traps: z.array(TrapSchema),
})

export const QuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  answer: z.union([z.number(), z.string()]),
  kind: z.string(),
  sql: z.string(),
})

export const MonthSchema = z.union([z.literal('all'), z.string().regex(/^\d{4}-\d{2}$/)])

export const FiltersSchema = z.object({
  month: MonthSchema,
  category: z.union([z.literal('all'), CategorySchema]),
  bank: z.union([z.literal('all'), BankSchema]),
  direction: z.union([z.literal('all'), DirectionSchema]),
  search: z.string(),
})

export const FormatSchema = z.enum(['csv', 'json'])

export const SourceSchema = z.enum(['sample', 'upload'])

// a row from someone's own statement before parsing: the fields every bank export has
export const InputRowSchema = z.object({
  date: z.string(),
  narration: z.string(),
  amount: z.union([z.number(), z.string()]),
  direction: z.string().optional(),
  bank: z.string().optional(),
})

export type Direction = z.infer<typeof DirectionSchema>
export type Bank = z.infer<typeof BankSchema>
export type Category = z.infer<typeof CategorySchema>
export type Transaction = z.infer<typeof TransactionSchema>
export type Question = z.infer<typeof QuestionSchema>
export type Month = z.infer<typeof MonthSchema>
export type FilterState = z.infer<typeof FiltersSchema>
export type Format = z.infer<typeof FormatSchema>
export type Source = z.infer<typeof SourceSchema>
export type InputRow = z.infer<typeof InputRowSchema>
