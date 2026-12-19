import { type Category } from '@/schema/ledger'
import { type UpiTxn } from '@/lib/parse'

// the same keyword rules as upievals/baseline.py: first match wins, narrower words first
const mRules: [Category, string[]][] = [
  ['refund', ['refund', 'rfnd']],
  ['salary', ['salary']],
  ['rent', ['rent']],
  ['groceries', ['instamart', 'blinkit', 'zepto', 'bigbasket']],
  ['food_delivery', ['swiggy', 'zomato']],
  ['shopping', ['amazon', 'flipkart', 'myntra']],
  ['transport', ['uber', 'ola', 'rapido']],
  ['fuel', ['fuel', 'petrol', 'iocl', 'indianoil', 'hpcl']],
  ['bills_utilities', ['airtel', 'jio', 'bescom', 'electricity']],
  ['entertainment', ['netflix', 'bookmyshow']],
  ['health', ['apollo', 'pharmacy']],
  ['travel', ['irctc', 'makemytrip']],
  ['education', ['udemy']],
  ['investments', ['zerodha', 'groww']],
  ['other', ['urban company', 'urbanclap']],
]

// personal handles: a phone-number VPA, or a PSP that issues handles to people rather than merchants
const mPersonalVpa = /^\d{10}@|@(ok(axis|hdfcbank|icici|sbi)|ybl|ibl|axl|apl|paytm)$/

export type Tagged = {
  category: Category
  merchant: string | null
  person: string | null
}

export const tagTxn = (txn: UpiTxn): Tagged => {
  const text = [txn.name, txn.vpa, txn.note].filter((part) => part !== null).join(' ').toLowerCase()
  const name = txn.name ?? txn.vpa
  const rule = mRules.find(([, words]) => words.some((word) => text.includes(word)))
  if (rule !== undefined) return { category: rule[0], merchant: name, person: null }
  if (txn.vpa !== null && mPersonalVpa.test(txn.vpa)) return { category: 'p2p_transfer', merchant: null, person: name }
  return { category: 'other', merchant: name, person: null }
}
