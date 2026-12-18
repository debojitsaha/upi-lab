import { type Provider } from '@/schema/ask'

export const mProviderLabels: Record<Provider, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
}

export const mDefaultModels: Record<Provider, string> = {
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-haiku-4-5',
}
