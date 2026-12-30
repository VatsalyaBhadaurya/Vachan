import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { SYSTEM_PROMPT } from '../shared/prompt.js'
import { createRateLimiter } from '../shared/rateLimit.js'
import { agentReplySchema } from '../shared/schema.js'
import { runTurn, TurnError, type CallModel } from '../shared/turn.js'

const MAX_BODY_CHARS = 80_000

const allowVisitor = createRateLimiter([
  { limit: 15, windowMs: 60_000 },
  { limit: 120, windowMs: 3_600_000 },
])
const allowInstance = createRateLimiter([{ limit: 600, windowMs: 3_600_000 }])

const isConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY)

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const fail = (status: number, code: string, message: string) =>
  json(status, { error: { code, message } })

const askClaude: CallModel = async (messages) => {
  const client = new Anthropic({ timeout: 25_000, maxRetries: 0 })
  const response = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || 'claude-opus-5-6',
    max_tokens: 4000,
    system: SYSTEM_PROMPT,
    messages,
    output_config: { effort: 'low', format: zodOutputFormat(agentReplySchema) },
  })
  if (response.stop_reason === 'refusal') {
    throw new TurnError(422, 'refused', 'The AI declined to answer that line. Try different words.')
  }
  return response.content.map((b) => (b.type === 'text' ? b.text : '')).join('')
}

/** Tells the page whether Live AI is available. Reveals nothing about the key. */
export function GET(): Response {
  return json(200, { live: isConfigured() })
}

export async function POST(request: Request): Promise<Response> {
  if (!isConfigured()) {
    return fail(503, 'not_configured', 'Live AI is not set up on this site. Scripted replay works without it.')
  }
  const visitor =
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    'unknown'
  if (!allowVisitor(visitor) || !allowInstance('all')) {
    return fail(429, 'rate_limited', 'Too many turns in a short time. Wait a minute, then send your line again.')
  }

  try {
    const raw = await request.text()
    if (raw.length > MAX_BODY_CHARS) return fail(413, 'too_large', 'This call is too long to continue.')
    let body: unknown
    try {
      body = JSON.parse(raw)
    } catch {
      return fail(400, 'bad_request', 'The request was not valid JSON.')
    }
    return json(200, { reply: await runTurn(body, askClaude) })
  } catch (error) {
    if (error instanceof TurnError) return fail(error.status, error.code, error.message)
    // Log the kind of failure only. Never log what the visitor typed.
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      console.error('Live AI: the provider rejected the API key')
      return fail(503, 'not_configured', 'Live AI is not set up correctly on this site. Scripted replay still works.')
    }
    if (error instanceof Anthropic.RateLimitError) {
      return fail(429, 'provider_busy', 'The AI service is busy. Wait a moment, then send your line again.')
    }
    if (error instanceof Anthropic.APIConnectionError) {
      return fail(504, 'timeout', 'The AI service did not answer in time. Send your line again.')
    }
    console.error('Live AI failed:', error instanceof Anthropic.APIError ? `HTTP ${error.status}` : 'unexpected error')
    return fail(502, 'provider_error', 'The AI service returned an error. Send your line again, or use Scripted replay.')
  }
}
