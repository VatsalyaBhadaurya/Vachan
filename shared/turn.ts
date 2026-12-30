import {
  agentReplySchema,
  callRequestSchema,
  enforceEvidence,
  type AgentReply,
  type Turn,
} from './schema.js'
import { MAX_OPERATOR_TURNS } from './limits.js'
import { CALL_CONNECTED, PREFERS } from './prompt.js'

export interface ModelMessage {
  role: 'user' | 'assistant'
  content: string
}
export type CallModel = (messages: ModelMessage[]) => Promise<string>

export class TurnError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** For the server log. Must not contain visitor text. */
    readonly logNote?: string,
  ) {
    super(message)
  }
}

/** One wording for each kind of provider failure, whichever model is in use. */
export function providerError(
  kind: 'refused' | 'bad_key' | 'busy' | 'timeout' | 'failed',
  httpStatus?: number,
): TurnError {
  switch (kind) {
    case 'refused':
      return new TurnError(422, 'refused', 'The AI declined to answer that line. Try different words.')
    case 'bad_key':
      return new TurnError(503, 'not_configured', 'Live AI is not set up correctly on this site. Scripted replay still works.', 'the provider rejected the API key')
    case 'busy':
      return new TurnError(429, 'provider_busy', 'The AI service is busy or over its quota. Wait a moment, then send your line again.', 'provider rate limit or quota reached')
    case 'timeout':
      return new TurnError(504, 'timeout', 'The AI service did not answer in time. Send your line again.', 'provider timeout or connection failure')
    case 'failed':
      return new TurnError(502, 'provider_error', 'The AI service returned an error. Send your line again, or use Scripted replay.', `provider returned HTTP ${httpStatus}`)
  }
}

export function toMessages(turns: Turn[], language?: 'hi' | 'en'): ModelMessage[] {
  const opening = language ? `${CALL_CONNECTED} ${PREFERS[language]}` : CALL_CONNECTED
  return [
    { role: 'user', content: opening },
    ...turns.map(
      (t): ModelMessage =>
        t.role === 'agent'
          ? { role: 'assistant', content: JSON.stringify(t.reply) }
          : { role: 'user', content: t.text },
    ),
  ]
}

function parseReply(text: string): AgentReply | null {
  try {
    const result = agentReplySchema.safeParse(JSON.parse(text))
    return result.success && result.data.say.trim() ? result.data : null
  } catch {
    return null
  }
}

/** Validates the request, asks the model, validates its JSON and retries once. */
export async function runTurn(body: unknown, callModel: CallModel): Promise<AgentReply> {
  const request = callRequestSchema.safeParse(body)
  if (!request.success) {
    throw new TurnError(400, 'bad_request', 'That message could not be read. Keep it under 400 characters.')
  }
  const { turns, language } = request.data
  if (turns.filter((t) => t.role === 'operator').length > MAX_OPERATOR_TURNS) {
    throw new TurnError(409, 'call_limit', `This call reached its limit of ${MAX_OPERATOR_TURNS} turns.`)
  }
  const messages = toMessages(turns, language)
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = parseReply(await callModel(messages))
    if (reply) return { ...reply, record: enforceEvidence(reply.record) }
  }
  throw new TurnError(502, 'bad_reply', 'The AI returned an unreadable reply twice. Nothing was saved. Send your line again.')
}
