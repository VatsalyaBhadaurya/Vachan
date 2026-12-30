import { selectModel } from '../shared/provider.js'
import { createRateLimiter } from '../shared/rateLimit.js'
import { runTurn, TurnError } from '../shared/turn.js'

const MAX_BODY_CHARS = 80_000

const allowVisitor = createRateLimiter([
  { limit: 15, windowMs: 60_000 },
  { limit: 120, windowMs: 3_600_000 },
])
const allowInstance = createRateLimiter([{ limit: 600, windowMs: 3_600_000 }])

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const fail = (status: number, code: string, message: string) =>
  json(status, { error: { code, message } })

/** Tells the page whether Live AI is available. Reveals nothing about the key. */
export function GET(): Response {
  return json(200, { live: selectModel(process.env) !== null })
}

export async function POST(request: Request): Promise<Response> {
  const model = selectModel(process.env)
  if (!model) {
    return fail(503, 'not_configured', 'Live AI is not set up on this site. Scripted replay works without it.')
  }
  const visitor =
    request.headers.get('cf-connecting-ip') ??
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
    return json(200, { reply: await runTurn(body, model) })
  } catch (error) {
    // Log the kind of failure only. Never log what the visitor typed.
    if (error instanceof TurnError) {
      if (error.logNote) console.error('Live AI:', error.logNote)
      return fail(error.status, error.code, error.message)
    }
    console.error('Live AI: unexpected error')
    return fail(502, 'provider_error', 'Something went wrong. Send your line again, or use Scripted replay.')
  }
}
