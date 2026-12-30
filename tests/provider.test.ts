import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { selectModel } from '../shared/provider'
import { SYSTEM_PROMPT } from '../shared/prompt'

/** Runs the real SDKs against a local stand-in, so no key or network is needed. */
let next: { status: number; body: unknown }
let seen: { url: string; key: string; body: any }
const server = http.createServer(async (req, res) => {
  let raw = ''
  for await (const chunk of req) raw += chunk
  seen = {
    url: req.url!,
    key: String(req.headers['x-goog-api-key'] ?? req.headers.authorization),
    body: JSON.parse(raw),
  }
  res.writeHead(next.status, { 'content-type': 'application/json' }).end(JSON.stringify(next.body))
})

beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  vi.stubEnv('GOOGLE_GEMINI_BASE_URL', url)
  vi.stubEnv('ANTHROPIC_BASE_URL', url)
})
afterAll(() => {
  vi.unstubAllEnvs()
  server.close()
})

const messages = [
  { role: 'user' as const, content: 'hi' },
  { role: 'assistant' as const, content: '{}' },
  { role: 'user' as const, content: 'yes' },
]
const candidate = (text: string, finishReason = 'STOP') => ({
  candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason }],
})
const googleError = (code: number, message: string) => ({ error: { code, message, status: 'X' } })

describe('selectModel', () => {
  it('is off without a key', () => {
    expect(selectModel({})).toBeNull()
    expect(selectModel({ GEMINI_API_KEY: '', ANTHROPIC_API_KEY: '' })).toBeNull()
  })
  it('prefers Gemini when both keys are set', async () => {
    next = { status: 200, body: candidate('ok') }
    await selectModel({ GEMINI_API_KEY: 'g', ANTHROPIC_API_KEY: 'a' })!(messages)
    expect(seen).toMatchObject({ key: 'g', url: expect.stringContaining('gemini-3.8-flash:generateContent') })
  })
  it('uses Claude when only its key is set', async () => {
    next = { status: 200, body: { content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn' } }
    expect(await selectModel({ ANTHROPIC_API_KEY: 'a' })!(messages)).toBe('ok')
    expect(seen).toMatchObject({ key: 'Bearer a', body: { model: 'claude-opus-5-6' } })
  })
})

describe('Gemini', () => {
  const ask = () => selectModel({ GEMINI_API_KEY: 'g', GEMINI_MODEL: 'gemini-test' })!(messages)

  it('sends the prompt, roles, schema and low thinking', async () => {
    next = { status: 200, body: candidate('{"a":1}') }
    expect(await ask()).toBe('{"a":1}')
    expect(seen.url).toContain('models/gemini-test:generateContent')
    expect(seen.body.contents.map((c: any) => c.role)).toEqual(['user', 'model', 'user'])
    expect(seen.body.systemInstruction.parts[0].text).toBe(SYSTEM_PROMPT)
    expect(seen.body.generationConfig).toMatchObject({
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: 'LOW' },
      responseJsonSchema: { type: 'object', required: expect.arrayContaining(['say', 'record']) },
    })
  })
  it.each([
    ['blocked prompt', 200, { promptFeedback: { blockReason: 'SAFETY' } }, 'refused'],
    ['blocked reply', 200, candidate('', 'SAFETY'), 'refused'],
    ['invalid key', 400, googleError(400, 'API key not valid. Please pass a valid API key.'), 'not_configured'],
    ['quota', 429, googleError(429, 'quota'), 'provider_busy'],
    ['bad request', 400, googleError(400, 'schema'), 'provider_error'],
  ])('maps %s to a clear error', async (_name, status, body, code) => {
    next = { status, body }
    await expect(ask()).rejects.toMatchObject({ code })
  })
})
