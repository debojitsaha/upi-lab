import { SealCheckIcon, SealQuestionIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'

import { type AskData } from '@/schema/ask'

type AnswerProps = {
  data: AskData
}

export const Answer = ({ data }: AnswerProps) => (
  <section className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <p className="text-lg font-medium text-zinc-900">{data.answer}</p>
      {data.verdict === 'pass' ? (
        <Badge tone="success">
          <SealCheckIcon className="size-3.5" />
          verified
        </Badge>
      ) : (
        <Badge tone="danger">
          <SealQuestionIcon className="size-3.5" />
          not verified
        </Badge>
      )}
    </div>
    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-zinc-500">
      <div className="flex gap-1">
        <dt>Value</dt>
        <dd className="font-medium text-zinc-900 tabular-nums">{data.value === null ? 'none' : data.value}</dd>
      </div>
      <div className="flex gap-1">
        <dt>Verdict</dt>
        <dd className="font-medium text-zinc-900">{data.verdict ?? 'none'}</dd>
      </div>
      <div className="flex gap-1">
        <dt>Attempts</dt>
        <dd className="font-medium text-zinc-900 tabular-nums">{data.attempts}</dd>
      </div>
    </dl>
    <div className="flex flex-col gap-1">
      <h3 className="text-xs font-medium text-zinc-500 uppercase">SQL</h3>
      <pre className="overflow-x-auto rounded-lg bg-zinc-900 p-3 font-mono text-xs text-zinc-100">{data.sql}</pre>
    </div>
    <div className="flex flex-col gap-1">
      <h3 className="text-xs font-medium text-zinc-500 uppercase">Judge reasons</h3>
      {data.judge_reasons.length === 0 ? (
        <p className="text-sm text-zinc-500">No reasons given.</p>
      ) : (
        <ul className="list-disc pl-5 text-sm text-zinc-700">
          {data.judge_reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  </section>
)
