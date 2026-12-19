import { type ChangeEvent, useState } from 'react'
import { EyeIcon, EyeSlashIcon, KeyIcon, ShieldCheckIcon, XIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Select } from '@/components/ui/select'

import { useKeyStore } from '@/stores/key'
import { ProviderSchema, TemperatureSchema } from '@/schema/ask'
import {
  mAppOrigin,
  mCustomModel,
  mMaxTemperature,
  mModelOptions,
  mProviderLabels,
} from '@/constants/provider'

const mProviderOptions = ProviderSchema.options.map((option) => ({ value: option, label: mProviderLabels[option] }))

export const KeyPanel = () => {
  const provider = useKeyStore((state) => state.provider)
  const apiKey = useKeyStore((state) => state.apiKey)
  const model = useKeyStore((state) => state.model)
  const temperature = useKeyStore((state) => state.temperature)
  const ollamaUrl = useKeyStore((state) => state.ollamaUrl)
  const setProvider = useKeyStore((state) => state.setProvider)
  const setApiKey = useKeyStore((state) => state.setApiKey)
  const setModel = useKeyStore((state) => state.setModel)
  const setTemperature = useKeyStore((state) => state.setTemperature)
  const setOllamaUrl = useKeyStore((state) => state.setOllamaUrl)
  const clear = useKeyStore((state) => state.clear)
  const [visible, setVisible] = useState(false)
  const [custom, setCustom] = useState(false)
  const models = mModelOptions[provider]
  const isCustom = custom || !models.includes(model)
  const isLocal = provider === 'ollama'
  const maxTemperature = mMaxTemperature[provider]

  const handleModel = (event: ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value
    setCustom(value === mCustomModel)
    if (value !== mCustomModel) setModel(value)
  }

  const handleProvider = (next: typeof provider) => {
    setCustom(false)
    setProvider(next)
  }

  const toggleVisible = () => setVisible((current) => !current)

  const handleTemperature = (event: ChangeEvent<HTMLInputElement>) => {
    const parsed = TemperatureSchema.max(maxTemperature).safeParse(event.target.valueAsNumber)
    if (parsed.success) setTemperature(parsed.data)
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold">
          <KeyIcon weight="fill" className="size-5 text-label-2" />
          {isLocal ? 'Your local model' : 'Your API key'}
        </h2>
        <Segmented label="Provider" value={provider} options={mProviderOptions} onChange={handleProvider} />
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Select label="Model" value={isCustom ? mCustomModel : model} onChange={handleModel}>
          {models.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
          <option value={mCustomModel}>Custom…</option>
        </Select>
        <Input
          label={`Temperature (0 to ${maxTemperature})`}
          type="number"
          inputMode="decimal"
          min={0}
          max={maxTemperature}
          step={0.1}
          value={temperature}
          onChange={handleTemperature}
        />
        {isLocal ? (
          <Input
            label="Ollama URL"
            value={ollamaUrl}
            onChange={(event) => setOllamaUrl(event.target.value)}
            spellCheck={false}
            className="w-full"
            wrapperClassName="sm:col-span-2"
          />
        ) : (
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
                className="absolute right-1 bottom-1 grid size-8 place-items-center rounded-lg text-label-2 hover:text-label focus-visible:outline-2 focus-visible:outline-ring"
              >
                {visible ? <EyeSlashIcon className="size-4" /> : <EyeIcon className="size-4" />}
              </button>
            </div>
            <Button variant="outline" className="h-10 text-[15px]" onClick={clear} disabled={apiKey.length === 0}>
              <XIcon className="size-4" />
              Clear
            </Button>
          </div>
        )}
      </div>
      {isCustom ? (
        <Input
          label="Custom model ID"
          value={model}
          onChange={(event) => setModel(event.target.value)}
          placeholder={isLocal ? 'Any model you have pulled, e.g. mistral:7b' : `Any ${mProviderLabels[provider]} model ID`}
          spellCheck={false}
          autoFocus
          wrapperClassName="sm:max-w-sm"
        />
      ) : null}
      {isLocal ? (
        <div className="flex flex-col gap-2 text-[13px] text-label-2">
          <p className="flex gap-2">
            <ShieldCheckIcon weight="fill" className="mt-0.5 size-4 shrink-0 text-positive" />
            Free and fully local: your questions go only to Ollama on your own machine. Start it so this page may call it:
          </p>
          <pre className="overflow-x-auto rounded-xl bg-code p-3 font-mono text-[12px] text-label">
            {`OLLAMA_ORIGINS=${mAppOrigin} ollama serve\nollama pull ${model}`}
          </pre>
          <p>Chrome may ask to let this site reach devices on your network. Allow it for localhost.</p>
        </div>
      ) : (
        <p className="flex gap-2 text-[13px] text-label-2">
          <ShieldCheckIcon weight="fill" className="mt-0.5 size-4 shrink-0 text-positive" />
          Your key stays in this tab's memory and goes only to {mProviderLabels[provider]}. Use a key with a spending
          limit. Closing the tab forgets it.
        </p>
      )}
    </section>
  )
}
