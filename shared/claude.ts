import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { SYSTEM_PROMPT } from './prompt.js'
import { agentReplySchema } from './schema.js'
import { providerError, type CallModel } from './turn.js'

export const askClaude =
  (apiKey: string, model = 'claude-opus-5-6'): CallModel =>
  async (messages) => {
    const client = new Anthropic({ apiKey, timeout: 25_000, maxRetries: 0 })
    try {
      const response = await client.messages.create({
        model,
        max_tokens: 4000,
        system: SYSTEM_PROMPT,
        messages,
        output_config: { effort: 'low', format: zodOutputFormat(agentReplySchema) },
      })
      if (response.stop_reason === 'refusal') throw providerError('refused')
      return response.content.map((b) => (b.type === 'text' ? b.text : '')).join('')
    } catch (error) {
      if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
        throw providerError('bad_key')
      }
      if (error instanceof Anthropic.RateLimitError) throw providerError('busy')
      if (error instanceof Anthropic.APIConnectionError) throw providerError('timeout')
      if (error instanceof Anthropic.APIError) throw providerError('failed', error.status)
      throw error
    }
  }
