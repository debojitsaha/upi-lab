import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

import { type Provider } from '@/schema/ask'
import { mDefaultModels, mDefaultOllamaUrl, mMaxTemperature } from '@/constants/provider'

type KeyStore = {
  provider: Provider
  apiKey: string
  model: string
  temperature: number
  ollamaUrl: string
  setProvider: (provider: Provider) => void
  setApiKey: (apiKey: string) => void
  setModel: (model: string) => void
  setTemperature: (temperature: number) => void
  setOllamaUrl: (ollamaUrl: string) => void
  clear: () => void
}

export const useKeyStore = create<KeyStore>()(
  immer((set) => ({
    provider: 'openai',
    apiKey: '',
    model: mDefaultModels.openai,
    temperature: 0,
    ollamaUrl: mDefaultOllamaUrl,
    setProvider: (provider) =>
      set((state) => {
        state.provider = provider
        state.model = mDefaultModels[provider]
        state.temperature = Math.min(state.temperature, mMaxTemperature[provider])
      }),
    setApiKey: (apiKey) =>
      set((state) => {
        state.apiKey = apiKey
      }),
    setModel: (model) =>
      set((state) => {
        state.model = model
      }),
    setTemperature: (temperature) =>
      set((state) => {
        state.temperature = temperature
      }),
    setOllamaUrl: (ollamaUrl) =>
      set((state) => {
        state.ollamaUrl = ollamaUrl
      }),
    clear: () =>
      set((state) => {
        state.apiKey = ''
      }),
  })),
)
