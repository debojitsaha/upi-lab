import { type AskData, type AskRequest, AskResponseSchema } from '@/schema/ask'

export const askJudge = async (request: AskRequest): Promise<AskData> => {
  let response: Response
  try {
    response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
  } catch (error) {
    throw new Error(`Could not reach the judge: ${error instanceof Error ? error.message : String(error)}`)
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new Error(`The judge returned ${response.status} ${response.statusText} without a JSON body`)
  }

  const parsed = AskResponseSchema.safeParse(body)
  if (!parsed.success) {
    throw new Error(`Unexpected response from the judge: ${parsed.error.message}`)
  }
  if (!parsed.data.success || parsed.data.data === null) {
    throw new Error(parsed.data.message)
  }
  return parsed.data.data
}
