import ledgerRaw from '@data/ledger.jsonl?raw'
import questionsRaw from '@data/questions.jsonl?raw'

import { parseLedger, parseQuestions } from '@/lib/ledger'

export const mLedger = parseLedger(ledgerRaw)

export const mQuestions = parseQuestions(questionsRaw)
