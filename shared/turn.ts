import {
  agentReplySchema,
  callRequestSchema,
  enforceEvidence,
  type AgentReply,
  type Turn,
} from './schema.js'
import { MAX_OPERATOR_TURNS } from './limits.js'
import { CALL_CONNECTED } from './prompt.js'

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
  ) {
    super(message)
  }
}

export function toMessages(turns: Turn[]): ModelMessage[] {
  return [
    { role: 'user', content: CALL_CONNECTED },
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
  const { turns } = request.data
  if (turns.filter((t) => t.role === 'operator').length > MAX_OPERATOR_TURNS) {
    throw new TurnError(409, 'call_limit', `This call reached its limit of ${MAX_OPERATOR_TURNS} turns.`)
  }
  const messages = toMessages(turns)
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = parseReply(await callModel(messages))
    if (reply) return { ...reply, record: enforceEvidence(reply.record) }
  }
  throw new TurnError(502, 'bad_reply', 'The AI returned an unreadable reply twice. Nothing was saved. Send your line again.')
}
