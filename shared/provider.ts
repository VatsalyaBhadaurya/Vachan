import { askClaude } from './claude.js'
import { askGemini } from './gemini.js'
import type { CallModel } from './turn.js'

type Env = Record<string, string | undefined>

/** Gemini runs if its key is set, otherwise Claude. Null means Live AI is off. */
export function selectModel(env: Env): CallModel | null {
  if (env.GEMINI_API_KEY) return askGemini(env.GEMINI_API_KEY, env.GEMINI_MODEL || undefined)
  if (env.ANTHROPIC_API_KEY) return askClaude(env.ANTHROPIC_API_KEY, env.ANTHROPIC_MODEL || undefined)
  return null
}
