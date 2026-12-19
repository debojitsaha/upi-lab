import { useState } from 'react'
import { EyeIcon, EyeSlashIcon, KeyIcon, ShieldCheckIcon, XIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'

import { useKeyStore } from '@/stores/key'
import { ProviderSchema } from '@/schema/ask'
import { mProviderLabels } from '@/constants/provider'

const mProviderOptions = ProviderSchema.options.map((option) => ({ value: option, label: mProviderLabels[option] }))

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
    <section className="flex flex-col gap-4 rounded-2xl bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold">
          <KeyIcon weight="fill" className="size-5 text-label-2" />
          Your API key
        </h2>
        <Segmented label="Provider" value={provider} options={mProviderOptions} onChange={setProvider} />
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
              className="w-full pr-10"
            />
            <button
              type="button"
              onClick={toggleVisible}
              aria-label={visible ? 'Hide key' : 'Show key'}
              className="absolute right-1 bottom-1 grid size-8 place-items-center rounded-lg text-label-2 hover:text-label focus-visible:outline-2 focus-visible:outline-accent"
            >
              {visible ? <EyeSlashIcon className="size-4" /> : <EyeIcon className="size-4" />}
            </button>
          </div>
          <Button variant="outline" className="h-10 text-[15px]" onClick={clear} disabled={apiKey.length === 0}>
            <XIcon className="size-4" />
            Clear
          </Button>
        </div>
      </div>
      <p className="flex gap-2 text-[13px] text-label-2">
        <ShieldCheckIcon weight="fill" className="mt-0.5 size-4 shrink-0 text-positive" />
        Your key stays in this tab's memory and goes only to {mProviderLabels[provider]}. Use a key with a spending
        limit. Closing the tab forgets it.
      </p>
    </section>
  )
}
