import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

import { type Provider } from '@/schema/ask'
import { mDefaultModels } from '@/constants/provider'

type KeyStore = {
  provider: Provider
  apiKey: string
  model: string
  setProvider: (provider: Provider) => void
  setApiKey: (apiKey: string) => void
  setModel: (model: string) => void
  clear: () => void
}

export const useKeyStore = create<KeyStore>()(
  immer((set) => ({
    provider: 'openai',
    apiKey: '',
    model: mDefaultModels.openai,
    setProvider: (provider) =>
      set((state) => {
        state.provider = provider
        state.model = mDefaultModels[provider]
      }),
    setApiKey: (apiKey) =>
      set((state) => {
        state.apiKey = apiKey
      }),
    setModel: (model) =>
      set((state) => {
        state.model = model
      }),
    clear: () =>
      set((state) => {
        state.apiKey = ''
      }),
  })),
)
