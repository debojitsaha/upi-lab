import { type FormEvent, useState } from 'react'
import { PaperPlaneRightIcon, WarningIcon } from '@phosphor-icons/react'
import { createFileRoute } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'
import { ErrorNotice, PageHeader } from '@/components/ui/page'
import { Answer } from '@/components/answer'
import { KeyPanel } from '@/components/key'

import { useAskMutation } from '@/hooks/ask'
import { useKeyStore } from '@/stores/key'
import { useLedgerStore } from '@/stores/ledger'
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
  const hasKey = useKeyStore((state) => state.provider === 'ollama' || state.apiKey.trim().length > 0)
  const blocked = askMutation.isPending || !hasKey
  const isSample = useLedgerStore((state) => state.source === 'sample')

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
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Ask the ledger"
        subtitle="An answer comes back only if the judge can check every number in it. Otherwise it abstains."
      />
      <KeyPanel />
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl bg-surface p-4 sm:p-5">
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={3}
          placeholder="How much did I spend on groceries in October 2026?"
          aria-label="Question"
          className="resize-y rounded-[10px] bg-fill p-3 text-[17px] placeholder:text-label-3 focus-visible:outline-2 focus-visible:outline-accent"
        />
        <div className={isSample ? 'flex flex-wrap gap-2' : 'hidden'}>
          {mExamples.map((example) => (
            <Button
              key={example.id}
              variant="outline"
              size="sm"
              className="h-auto rounded-full py-1.5 text-left font-normal"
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
        <ErrorNotice icon={<WarningIcon weight="fill" className="size-4" />}>{askMutation.error.message}</ErrorNotice>
      ) : null}
      {askMutation.isSuccess ? <Answer data={askMutation.data} /> : null}
    </div>
  )
}
