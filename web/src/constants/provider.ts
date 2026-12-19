import { type Provider } from '@/schema/ask'

export const mProviderLabels: Record<Provider, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  ollama: 'Ollama',
}

export const mDefaultModels: Record<Provider, string> = {
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-haiku-4-5',
  ollama: 'qwen3.5:9b',
}

// Anthropic caps temperature at 1; the others accept up to 2
export const mMaxTemperature: Record<Provider, number> = {
  openai: 2,
  anthropic: 1,
  ollama: 2,
}

export const mDefaultOllamaUrl = 'http://localhost:11434'
export const mAppOrigin = 'https://upi-lab.netlify.app'
