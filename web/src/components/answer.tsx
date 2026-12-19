import { SealCheckIcon, SealQuestionIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'

import { type AskData } from '@/schema/ask'

type AnswerProps = {
  data: AskData
}

export const Answer = ({ data }: AnswerProps) => (
  <section aria-live="polite" className="flex flex-col gap-5 rounded-2xl bg-surface p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <p className="text-[20px] leading-snug font-semibold">{data.answer}</p>
      {data.verdict === 'pass' ? (
        <Badge tone="success">
          <SealCheckIcon weight="fill" className="size-3.5" />
          Verified
        </Badge>
      ) : (
        <Badge tone="danger">
          <SealQuestionIcon weight="fill" className="size-3.5" />
          Not verified
        </Badge>
      )}
    </div>
    <dl className="grid grid-cols-3 divide-x divide-separator rounded-xl bg-fill text-center">
      {[
        ['Value', data.value === null ? 'none' : String(data.value)],
        ['Verdict', data.verdict ?? 'none'],
        ['Attempts', String(data.attempts)],
      ].map(([term, detail]) => (
        <div key={term} className="flex flex-col gap-0.5 px-2 py-2.5">
          <dt className="text-[12px] text-label-2">{term}</dt>
          <dd className="text-[15px] font-semibold tabular-nums">{detail}</dd>
        </div>
      ))}
    </dl>
    <div className="flex flex-col gap-1.5">
      <h3 className="text-[13px] font-medium text-label-2 uppercase">SQL</h3>
      <pre className="overflow-x-auto rounded-xl bg-code p-3 font-mono text-[13px] text-label">{data.sql}</pre>
    </div>
    <div className="flex flex-col gap-1.5">
      <h3 className="text-[13px] font-medium text-label-2 uppercase">Judge reasons</h3>
      {data.judge_reasons.length === 0 ? (
        <p className="text-[15px] text-label-2">No reasons given.</p>
      ) : (
        <ul className="list-disc pl-5 text-[15px] text-label">
          {data.judge_reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  </section>
)
