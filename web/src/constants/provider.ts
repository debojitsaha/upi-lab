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

// the dropdown's choices; Custom takes any other model ID the provider serves
export const mModelOptions: Record<Provider, readonly string[]> = {
  openai: ['gpt-4.1-mini', 'gpt-4.1-nano', 'gpt-4.1', 'gpt-4o-mini', 'gpt-4o'],
  anthropic: ['claude-haiku-4-5', 'claude-sonnet-4-5', 'claude-haiku-5-5', 'claude-sonnet-5-5'],
  ollama: ['qwen3.5:9b', 'qwen3.5:4b', 'llama3.1:8b', 'gemma3:12b'],
}

export const mCustomModel = 'custom'

// Anthropic caps temperature at 1; the others accept up to 2
export const mMaxTemperature: Record<Provider, number> = {
  openai: 2,
  anthropic: 1,
  ollama: 2,
}

export const mDefaultOllamaUrl = 'http://localhost:11434'
export const mAppOrigin = 'https://upi-lab.netlify.app'
