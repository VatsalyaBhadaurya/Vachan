import { z } from 'zod'
import { MAX_OPERATOR_CHARS, MAX_OPERATOR_TURNS } from './limits.js'

const status = z.enum(['yes', 'no', 'unknown'])
const plain = z.object({ status, quote: z.string() })
const person = z.object({ status, arrival_minutes: z.number().nullable(), quote: z.string() })

export const agentReplySchema = z.object({
  say: z.string(),
  language: z.enum(['hi', 'en', 'mixed']),
  record: z.object({
    icu_bed: plain,
    ventilator: plain,
    blood: z.object({ status, groups: z.array(z.string()), quote: z.string() }),
    anaesthetist: person,
    surgeon: person,
    oxygen: plain,
  }),
  read_back_confirmed: z.boolean(),
  call_ended: z.boolean(),
})

export type AgentReply = z.infer<typeof agentReplySchema>
export type CallRecord = AgentReply['record']

/** Limits on what a browser may send back as the agent's earlier turns. */
const agentTurn = z.object({
  role: z.literal('agent'),
  reply: agentReplySchema.extend({ say: z.string().max(1500) }),
})
const operatorTurn = z.object({
  role: z.literal('operator'),
  text: z.string().trim().min(1).max(MAX_OPERATOR_CHARS),
})

export type Turn = z.infer<typeof agentTurn> | z.infer<typeof operatorTurn>

export const callRequestSchema = z.object({
  /** The language the visitor chose on the phone, so the greeting matches it. */
  language: z.enum(['hi', 'en']).optional(),
  turns: z
    .array(z.discriminatedUnion('role', [agentTurn, operatorTurn]))
    .max(MAX_OPERATOR_TURNS * 2 + 2)
    .refine(
      (turns) =>
        turns.length % 2 === 0 &&
        turns.every((t, i) => t.role === (i % 2 === 0 ? 'agent' : 'operator')),
      'Turns must alternate, agent first, and end with the operator.',
    ),
})

const HEDGE =
  /\b(i think|i guess|maybe|perhaps|probably|might|not sure|unsure|shayad|lagta hai|pata nahi|pakka nahi)\b|शायद|लगता है|पता नहीं|पक्का नहीं/i

/** The operator's words describe someone who is on call or on the way. */
const ON_CALL = /on[\s-]?call|\bmin(ute)?s?\b|\bhours?\b|\bghant[ae]|ऑन[\s-]?कॉल|मिनट|घंट/i

/**
 * Second check on the model. A yes or no needs the operator's own words behind it,
 * and a hedge is not an answer. Anything else is stored as unknown.
 */
export function enforceEvidence(record: CallRecord): CallRecord {
  const check = <F extends { status: 'yes' | 'no' | 'unknown'; quote: string }>(field: F): F =>
    field.status !== 'unknown' && (!field.quote.trim() || HEDGE.test(field.quote))
      ? { ...field, status: 'unknown' }
      : field
  // Models file "on call, 30 minutes" as yes, no or unknown. Here it always counts as
  // yes, with the arrival time beside it. A plain "no" stays a no.
  const checkPerson = (field: z.infer<typeof person>) =>
    check(
      field.arrival_minutes !== null &&
        field.quote.trim() &&
        (field.status === 'unknown' || (field.status === 'no' && ON_CALL.test(field.quote)))
        ? { ...field, status: 'yes' as const }
        : field,
    )
  return {
    icu_bed: check(record.icu_bed),
    ventilator: check(record.ventilator),
    blood: check(record.blood),
    anaesthetist: checkPerson(record.anaesthetist),
    surgeon: checkPerson(record.surgeon),
    oxygen: check(record.oxygen),
  }
}
