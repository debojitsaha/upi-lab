import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { z } from 'zod'

import { useKeyStore } from '@/stores/key'
import { useLedgerStore } from '@/stores/ledger'
import { type AskData, type AskRequest, type JudgeStep, type KeySettings, KeySettingsSchema } from '@/schema/ask'
import { mAppOrigin, mProviderLabels } from '@/constants/provider'

const mStatusSchema = z.object({ status: z.number() })
const mKeyPattern = /sk-[\w*.-]+/g

const redact = (message: string, apiKey: string) => message.replaceAll(apiKey, '[key]').replace(mKeyPattern, '[key]')

const describeError = (error: unknown, { provider, apiKey, model, ollamaUrl }: KeySettings) => {
  const label = mProviderLabels[provider]
  const message = redact(error instanceof Error ? error.message : String(error), apiKey)
  const status = mStatusSchema.safeParse(error)
  if (status.success) {
    switch (status.data.status) {
      case 401:
        return `${label} rejected the API key. Check that it is correct and still active.`
      case 403:
        return `${label} refused the request (403). The key may not have access to ${model}.`
      case 404:
        return `${label} has no model called "${model}" for this key. Check the model name.`
      case 429:
        return `${label} rate limit or quota reached (429). Check your plan or spending limit, then try again.`
      default:
        return `${label} returned an error (${status.data.status}): ${message}`
    }
  }
  if (error instanceof TypeError || (error instanceof Error && error.name.startsWith('APIConnection'))) {
    if (provider === 'ollama') {
      return `Could not reach Ollama at ${ollamaUrl}. Start it with OLLAMA_ORIGINS=${mAppOrigin} ollama serve, then try again.`
    }
    return `Could not reach ${label}. Check your connection; an extension or network filter may be blocking it.`
  }
  return `The judge failed: ${message}`
}

export const useAskMutation = () => {
  const [step, setStep] = useState<JudgeStep>('writing')

  const askMutation = useMutation({
    mutationKey: ['ask'],
    mutationFn: async ({ question }: AskRequest): Promise<AskData> => {
      const settings = KeySettingsSchema.safeParse(useKeyStore.getState())
      if (!settings.success) throw new Error(settings.error.issues[0]?.message ?? 'Check the model settings first.')
      setStep('writing')
      try {
        const [{ ask, buildJudge }, { makeModel }] = await Promise.all([import('@/lib/judge'), import('@/lib/model')])
        return await ask(buildJudge(await makeModel(settings.data), useLedgerStore.getState().rows), question, setStep)
      } catch (error) {
        throw new Error(describeError(error, settings.data))
      }
    },
  })

  return { askMutation, step }
}
