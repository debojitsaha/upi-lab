import { type Bank } from '@/schema/ledger'

// a TypeScript port of upiparse/layouts.py; tests/parse.test.ts checks both give the same fields
const mRrn = String.raw`(?<rrn>\d{12})`
const mDir = String.raw`(?<dir>DR|CR)`
const mVpa = String.raw`(?<vpa>[^/]+@[^/]*)`
const mTail = String.raw`(?:/(?<note>.*))?`
// a segment that is not a P2x payment type or DR/CR, so Axis, PNB and IndusInd lines don't read as names or notes
const mNotTag = String.raw`(?!(?:P2[AMPV]|DR|CR)/)`

const full = (source: string) => new RegExp(`^(?:${source})$`)

export const mLayouts: Record<Bank, RegExp[]> = {
  hdfc: [
    full(
      String.raw`UPI-(?<name>.*)-(?<vpa>[^-/]+@[^-/]*)-(?<bank_code>[A-Z]{4}0[A-Z0-9]{6})-` +
        mRrn +
        String.raw`(?:-(?<note>.*))?`,
    ),
  ],
  sbi: [
    full(
      String.raw`(?:TO TRANSFER-|BY TRANSFER-|WDL TFR |DEP TFR )?UPI/` +
        `${mDir}/${mRrn}` +
        String.raw`/(?<name>[^/]*)/(?<bank_code>[A-Z]{4})/` +
        mVpa +
        mTail,
    ),
  ],
  yes: [
    full(
      `UPI/${mDir}` + String.raw`/[A-Za-z]?` + mRrn + String.raw`/(?<name>[^/]*)/(?<bank_code>[A-Za-z]{4})/` + mVpa + mTail,
    ),
  ],
  idfc: [full(`UPI/${mDir}/${mRrn}` + String.raw`/(?<name>[^/]*)/` + mVpa + String.raw`/(?<bank_code>[A-Z]{4})` + mTail)],
  au: [
    full(`UPI/${mDir}/${mRrn}` + String.raw`/(?<name>[^/]*)/(?<bank_code>AUBL)/[^/@]*` + mTail),
    full(`UPI/${mDir}/${mRrn}` + String.raw`/(?<name>[^/]*)/` + mVpa + String.raw`/(?<bank_code>AUBL)` + mTail),
  ],
  icici: [
    full(`UPI/${mRrn}/${mNotTag}` + String.raw`(?<note>[^/]*)/` + mVpa + String.raw`(?:/.*)?`),
    full(String.raw`UPI/(?<name>[^/]*)/` + mVpa + String.raw`/(?<note>[^/]*)/[^/]*/` + mRrn + String.raw`(?:/.*)?`),
  ],
  axis: [full(String.raw`UPI/P2[AMP]/` + mRrn + String.raw`/(?<name>[^/]*)(?:/[^/]*` + mTail + ')?')],
  kotak: [full(`UPI/${mNotTag}` + String.raw`(?<name>[^/]*)/` + mRrn + mTail)],
  bob: [
    full(`UPI/${mRrn}` + String.raw`/\d{2}:\d{2}:\d{2}/UPI/` + mVpa + mTail),
    full(`UPI/${mRrn}/${mNotTag}` + String.raw`(?<name>[^/]*)/[^/@]*`),
  ],
  pnb: [full(`UPI/${mRrn}` + String.raw`/P2[AMV]/(?:` + mVpa + String.raw`|[^/@]*)(?:/(?<name>[^/]*))?`)],
  federal: [
    full(String.raw`UPI (?<dir>IN|OUT)/` + `${mRrn}/${mVpa}${mTail}`),
    full(String.raw`UPI (?<dir>CREDIT) ` + mRrn),
  ],
  indusind: [full(`UPI/${mRrn}/${mDir}` + String.raw`/(?<name>[^/]*)/(?<bank_code>[A-Z]{4})(?:/.*)?`)],
}
