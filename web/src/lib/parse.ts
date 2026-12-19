import { type Bank, type Direction, BankSchema } from '@/schema/ledger'
import { mLayouts } from '@/lib/layouts'

export type UpiTxn = {
  bank: Bank | null
  direction: Direction
  rrn: string
  name: string | null
  vpa: string | null
  psp: string | null
  bank_code: string | null
  note: string | null
}

const mRrnPattern = /(?<!\d)\d{12}(?!\d)/
const mEmpty = new Set(['', 'NA', 'N/A'])
const mMarkers: Record<string, Direction> = {
  DR: 'debit',
  OUT: 'debit',
  CR: 'credit',
  IN: 'credit',
  CREDIT: 'credit',
}

const same = (left: UpiTxn, right: UpiTxn) => JSON.stringify(left) === JSON.stringify(right)

export const parseNarration = (narration: string, bank?: Bank, direction?: Direction): UpiTxn => {
  // PDF wrapping breaks lines mid-token, so join them with no space; SBI pads lines with a trailing "--"
  const text = narration.replaceAll('\r', '').replaceAll('\n', '').trim().replace(/-+$/, '')
  if (!text.includes('UPI')) throw new Error(`not a UPI narration: ${narration}`)
  if (!mRrnPattern.test(text)) throw new Error(`no 12-digit RRN in UPI narration: ${narration}`)
  const matches: [Bank, UpiTxn][] = []
  for (const layoutBank of bank === undefined ? BankSchema.options : [bank]) {
    for (const pattern of mLayouts[layoutBank]) {
      const groups = text.match(pattern)?.groups
      if (groups === undefined) continue
      const name = (groups.name ?? '').split(/\s+/).filter(Boolean).join(' ')
      const note = (groups.note ?? '').trim()
      const vpa = (groups.vpa ?? '').trim().toLowerCase()
      const marker = groups.dir
      matches.push([
        layoutBank,
        {
          bank: null,
          direction: marker === undefined ? (direction ?? 'unknown') : (mMarkers[marker] ?? 'unknown'),
          rrn: groups.rrn ?? '',
          name: mEmpty.has(name) ? null : name,
          vpa: vpa.length > 0 ? vpa : null,
          psp: vpa.includes('@') ? vpa.slice(vpa.indexOf('@') + 1) || null : null,
          bank_code: groups.bank_code ?? null,
          note: mEmpty.has(note) ? null : note,
        },
      ])
    }
  }
  const first = matches[0]
  if (first === undefined) throw new Error(`no ${bank ?? 'known'} layout matches UPI narration: ${narration}`)
  if (matches.some(([, txn]) => !same(txn, first[1]))) {
    throw new Error(`layouts disagree on the fields of UPI narration: ${narration}`)
  }
  const banks = new Set(matches.map(([layoutBank]) => layoutBank))
  return { ...first[1], bank: banks.size === 1 ? first[0] : null }
}
