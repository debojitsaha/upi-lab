import { ChatAnthropic } from '@langchain/anthropic'
import { ChatOpenAI } from '@langchain/openai'

import { type KeySettings } from '@/schema/ask'

export const makeModel = ({ provider, apiKey, model }: KeySettings) =>
  provider === 'openai'
    ? new ChatOpenAI({ apiKey, model, temperature: 0, configuration: { dangerouslyAllowBrowser: true } })
    : new ChatAnthropic({ apiKey, model, temperature: 0, clientOptions: { dangerouslyAllowBrowser: true } })
