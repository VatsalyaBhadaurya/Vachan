import { ApiError, GoogleGenAI, ThinkingLevel } from '@google/genai'
import { z } from 'zod'
import { SYSTEM_PROMPT } from './prompt.js'
import { agentReplySchema } from './schema.js'
import { providerError, TurnError, type CallModel } from './turn.js'

const responseJsonSchema = z.toJSONSchema(agentReplySchema)

export const askGemini =
  (apiKey: string, model = 'gemini-3.8-flash'): CallModel =>
  async (messages) => {
    const client = new GoogleGenAI({ apiKey, httpOptions: { timeout: 25_000 } })
    try {
      const response = await client.models.generateContent({
        model,
        contents: messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        config: {
          systemInstruction: SYSTEM_PROMPT,
          maxOutputTokens: 4000,
          responseMimeType: 'application/json',
          responseJsonSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
      const reason = response.candidates?.[0]?.finishReason
      if (response.promptFeedback?.blockReason || (reason && !['STOP', 'MAX_TOKENS'].includes(reason))) {
        throw providerError('refused')
      }
      return response.text ?? ''
    } catch (error) {
      if (error instanceof TurnError) throw error
      if (error instanceof ApiError) {
        // Gemini reports an invalid key as HTTP 400.
        if ([401, 403].includes(error.status) || /API[_ ]key/i.test(error.message)) throw providerError('bad_key')
        if (error.status === 429) throw providerError('busy')
        throw providerError('failed', error.status)
      }
      throw providerError('timeout')
    }
  }
