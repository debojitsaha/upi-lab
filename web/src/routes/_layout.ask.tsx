import { type FormEvent, useState } from 'react'
import { PaperPlaneRightIcon, WarningIcon } from '@phosphor-icons/react'
import { createFileRoute } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'
import { Answer } from '@/components/answer'
import { KeyPanel } from '@/components/key'

import { useAskMutation } from '@/hooks/ask'
import { useKeyStore } from '@/stores/key'
import { type JudgeStep, AskRequestSchema } from '@/schema/ask'
import { mQuestions } from '@/lib/data'
import { pickExamples } from '@/lib/ledger'

export const Route = createFileRoute('/_layout/ask')({
  component: AskRoute,
})

const mExamples = pickExamples(mQuestions, 6)

const mStepLabels: Record<JudgeStep, string> = {
  writing: 'Writing SQL…',
  checking: 'Checking…',
}

function AskRoute() {
  const [question, setQuestion] = useState('')
  const { askMutation, step } = useAskMutation()
  const hasKey = useKeyStore((state) => state.apiKey.trim().length > 0)
  const blocked = askMutation.isPending || !hasKey

  const ask = (text: string) => {
    const parsed = AskRequestSchema.safeParse({ question: text })
    if (!parsed.success) return
    askMutation.mutate(parsed.data)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    ask(question)
  }

  const handleExample = (text: string) => {
    setQuestion(text)
    ask(text)
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Ask the ledger</h1>
      <KeyPanel />
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4">
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={3}
          placeholder="How much did I spend on groceries in October 2026?"
          className="resize-y rounded-lg border border-zinc-200 p-3 text-sm placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-emerald-600"
        />
        <div className="flex flex-wrap gap-2">
          {mExamples.map((example) => (
            <Button
              key={example.id}
              variant="outline"
              size="sm"
              className="h-auto py-1.5 text-left font-normal"
              disabled={blocked}
              onClick={() => handleExample(example.question)}
            >
              {example.question}
            </Button>
          ))}
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={blocked || question.trim().length === 0}>
            <PaperPlaneRightIcon className="size-4" />
            {askMutation.isPending ? mStepLabels[step] : 'Ask'}
          </Button>
        </div>
      </form>
      {askMutation.isError ? (
        <div className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <WarningIcon className="mt-0.5 size-4 shrink-0" />
          <p>{askMutation.error.message}</p>
        </div>
      ) : null}
      {askMutation.isSuccess ? <Answer data={askMutation.data} /> : null}
    </div>
  )
}
