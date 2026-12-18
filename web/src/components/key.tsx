import { useState } from 'react'
import { EyeIcon, EyeSlashIcon, KeyIcon, ShieldCheckIcon, XIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { useKeyStore } from '@/stores/key'
import { ProviderSchema } from '@/schema/ask'
import { cn } from '@/lib/utils'
import { mProviderLabels } from '@/constants/provider'

export const KeyPanel = () => {
  const provider = useKeyStore((state) => state.provider)
  const apiKey = useKeyStore((state) => state.apiKey)
  const model = useKeyStore((state) => state.model)
  const setProvider = useKeyStore((state) => state.setProvider)
  const setApiKey = useKeyStore((state) => state.setApiKey)
  const setModel = useKeyStore((state) => state.setModel)
  const clear = useKeyStore((state) => state.clear)
  const [visible, setVisible] = useState(false)

  const toggleVisible = () => setVisible((current) => !current)

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
          <KeyIcon className="size-4 text-zinc-500" />
          Your API key
        </h2>
        <div className="inline-flex w-fit rounded-lg border border-zinc-200 p-1">
          {ProviderSchema.options.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === provider}
              onClick={() => setProvider(option)}
              className={cn(
                'rounded-md px-3 py-1 text-sm font-medium',
                option === provider ? 'bg-emerald-600 text-white' : 'text-zinc-600 hover:bg-zinc-100',
              )}
            >
              {mProviderLabels[option]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Input label="Model" value={model} onChange={(event) => setModel(event.target.value)} spellCheck={false} />
        <div className="flex items-end gap-2 sm:col-span-2">
          <div className="relative flex-1">
            <Input
              label="API key"
              type={visible ? 'text' : 'password'}
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder={`Paste your ${mProviderLabels[provider]} key`}
              autoComplete="off"
              spellCheck={false}
              className="w-full pr-9"
            />
            <button
              type="button"
              onClick={toggleVisible}
              aria-label={visible ? 'Hide key' : 'Show key'}
              className="absolute right-2 bottom-2 rounded p-0.5 text-zinc-400 hover:text-zinc-700"
            >
              {visible ? <EyeSlashIcon className="size-4" /> : <EyeIcon className="size-4" />}
            </button>
          </div>
          <Button variant="outline" className="h-9" onClick={clear} disabled={apiKey.length === 0}>
            <XIcon className="size-4" />
            Clear
          </Button>
        </div>
      </div>
      <p className="flex gap-2 text-sm text-zinc-500">
        <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-600" />
        Your key stays in this tab's memory and goes only to {mProviderLabels[provider]}. Use a key with a spending
        limit. Closing the tab forgets it.
      </p>
    </section>
  )
}
