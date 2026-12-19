import { type KeySettings } from '@/schema/ask'
import { type JudgeModel } from '@/lib/judge'
import { mMaxTemperature } from '@/constants/provider'

// each provider's SDK is its own chunk, so the browser downloads only the one in use
export const makeModel = async ({ provider, apiKey, model, temperature, ollamaUrl }: KeySettings): Promise<JudgeModel> => {
  const capped = Math.min(temperature, mMaxTemperature[provider])
  switch (provider) {
    case 'openai': {
      const { ChatOpenAI } = await import('@langchain/openai')
      return new ChatOpenAI({ apiKey, model, temperature: capped, configuration: { dangerouslyAllowBrowser: true } })
    }
    case 'anthropic': {
      const { ChatAnthropic } = await import('@langchain/anthropic')
      return new ChatAnthropic({ apiKey, model, temperature: capped, clientOptions: { dangerouslyAllowBrowser: true } })
    }
    case 'ollama': {
      const { ChatOllama } = await import('@langchain/ollama')
      // thinking models can spend the whole context window reasoning; answer directly
      return new ChatOllama({ baseUrl: ollamaUrl, model, temperature: capped, think: false })
    }
  }
}
