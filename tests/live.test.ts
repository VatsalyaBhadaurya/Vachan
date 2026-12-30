import { describe, expect, it, vi } from 'vitest'
import { runTurn, toMessages } from '../shared/turn'
import { MAX_OPERATOR_TURNS } from '../shared/limits'
import { createRateLimiter } from '../shared/rateLimit'
import { enforceEvidence, type AgentReply, type Turn } from '../shared/schema'

const reply = (over: Partial<AgentReply> = {}): AgentReply => ({
  say: 'Is an ICU bed free right now?',
  language: 'en',
  record: {
    icu_bed: { status: 'unknown', quote: '' },
    ventilator: { status: 'unknown', quote: '' },
    blood: { status: 'unknown', groups: [], quote: '' },
    anaesthetist: { status: 'unknown', arrival_minutes: null, quote: '' },
    surgeon: { status: 'unknown', arrival_minutes: null, quote: '' },
    oxygen: { status: 'unknown', quote: '' },
  },
  read_back_confirmed: false,
  call_ended: false,
  ...over,
})
const turns = (n: number): Turn[] =>
  Array.from({ length: n }, () => [
    { role: 'agent' as const, reply: reply() },
    { role: 'operator' as const, text: 'Yes' },
  ]).flat()

describe('runTurn', () => {
  it('returns a valid reply on the first try', async () => {
    const model = vi.fn(async () => JSON.stringify(reply()))
    expect((await runTurn({ turns: [] }, model)).say).toContain('ICU')
    expect(model).toHaveBeenCalledTimes(1)
  })
  it('retries once after invalid JSON', async () => {
    const model = vi.fn().mockResolvedValueOnce('Sure! {').mockResolvedValueOnce(JSON.stringify(reply()))
    await runTurn({ turns: [] }, model)
    expect(model).toHaveBeenCalledTimes(2)
  })
  it('gives a clear error after two invalid replies', async () => {
    const model = vi.fn(async () => '{"say":"hello"}')
    await expect(runTurn({ turns: [] }, model)).rejects.toMatchObject({ code: 'bad_reply', status: 502 })
    expect(model).toHaveBeenCalledTimes(2)
  })
  it('caps a call at 20 operator turns', async () => {
    const model = vi.fn(async () => JSON.stringify(reply()))
    await runTurn({ turns: turns(MAX_OPERATOR_TURNS) }, model)
    await expect(runTurn({ turns: turns(MAX_OPERATOR_TURNS + 1) }, model)).rejects.toMatchObject({ code: 'call_limit' })
    expect(model).toHaveBeenCalledTimes(1)
  })
  it.each([
    ['no turns', {}],
    ['wrong order', { turns: [{ role: 'operator', text: 'Hi' }] }],
    ['operator line too long', { turns: [turns(1)[0], { role: 'operator', text: 'x'.repeat(401) }] }],
  ])('rejects a bad request: %s', async (_name, body) => {
    const model = vi.fn()
    await expect(runTurn(body, model)).rejects.toMatchObject({ status: 400 })
    expect(model).not.toHaveBeenCalled()
  })
  it('tells the model which language the visitor chose', () => {
    expect(toMessages([], 'en')[0].content).toContain('English')
    expect(toMessages([], 'hi')[0].content).toContain('Hindi')
  })
  it('starts with a user message and alternates', () => {
    expect(toMessages(turns(2)).map((m) => m.role)).toEqual(['user', 'assistant', 'user', 'assistant', 'user'])
  })
})

describe('enforceEvidence', () => {
  const blood = (status: 'yes' | 'no', quote: string) =>
    enforceEvidence({ ...reply().record, blood: { status, groups: [], quote } }).blood.status

  it('keeps clear answers', () => {
    expect(blood('yes', 'Yes, O positive')).toBe('yes')
    expect(blood('no', 'खून नहीं है')).toBe('no')
  })
  it.each(['I think so', 'Maybe', 'शायद होगा', 'Shayad hai', ''])('turns %j into unknown, not no', (quote) => {
    expect(blood('yes', quote)).toBe('unknown')
    expect(blood('no', quote)).toBe('unknown')
  })
})

describe('on-call staff', () => {
  const surgeon = (status: 'yes' | 'no' | 'unknown', arrival_minutes: number | null, quote: string) =>
    enforceEvidence({ ...reply().record, surgeon: { status, arrival_minutes, quote } }).surgeon.status

  it('counts a stated arrival time as yes, in any language', () => {
    expect(surgeon('unknown', 30, 'सर्जन ऑन कॉल हैं, तीस मिनट लगेंगे।')).toBe('yes')
    expect(surgeon('yes', 20, 'He is on call, about 20 minutes')).toBe('yes')
  })
  it('stays unknown without a time, without words, or with a hedge', () => {
    expect(surgeon('unknown', null, 'He is on call')).toBe('unknown')
    expect(surgeon('unknown', 30, '')).toBe('unknown')
    expect(surgeon('unknown', 30, 'Maybe 30 minutes')).toBe('unknown')
  })
  it('corrects a no when the operator said on call with a time', () => {
    expect(surgeon('no', 20, 'He is on call, twenty minutes')).toBe('yes')
    expect(surgeon('no', 30, 'सर्जन ऑन कॉल हैं, तीस मिनट लगेंगे।')).toBe('yes')
    expect(surgeon('no', 20, 'Maybe, he is on call, 20 minutes')).toBe('unknown')
  })
  it('never overrides a plain no', () => {
    expect(surgeon('no', null, 'No surgeon on call today')).toBe('no')
    expect(surgeon('no', 30, 'No, not today')).toBe('no')
  })
})

describe('rate limiter', () => {
  it('blocks past the limit, per key, and recovers', () => {
    const allow = createRateLimiter([{ limit: 2, windowMs: 1000 }])
    expect([allow('a', 0), allow('a', 1), allow('a', 2), allow('b', 2)]).toEqual([true, true, false, true])
    expect(allow('a', 1500)).toBe(true)
  })
})
