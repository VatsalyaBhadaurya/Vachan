import {
  FAILED_TRANSFER_MINUTES,
  HALF_LIFE_MINUTES,
  MIN_CALL_GAP_MINUTES,
  PRIOR_CHECKED,
  PRIOR_CORRECT,
  RECALL_THRESHOLD,
  RESOURCES,
  type Resource,
} from './config'

export type Status = 'yes' | 'no' | 'unknown'

export interface Answer {
  status: Status
  /** Simulated minute at which the operator gave this answer. */
  askedAt: number
  /** The operator's own words. */
  quote?: string
  groups?: string[]
  /** Set when a person is on call rather than present. */
  arrivalMinutes?: number | null
}

/** A missing key means the hospital was never asked. */
export type Answers = Partial<Record<Resource, Answer>>

export interface History {
  correct: number
  checked: number
}

export interface EngineHospital {
  id: string
  history: History
  answers: Answers
  lastCallAt: number | null
}

export function reliability({ correct, checked }: History): number {
  return (correct + PRIOR_CORRECT) / (checked + PRIOR_CHECKED)
}

export function confidence(
  answer: Answer | undefined,
  resource: Resource,
  history: History,
  now: number,
): number {
  if (!answer || answer.status === 'unknown') return 0
  const age = Math.max(0, now - answer.askedAt)
  return reliability(history) * 0.5 ** (age / HALF_LIFE_MINUTES[resource])
}

export function pReady(answer: Answer | undefined, conf: number): number {
  if (!answer || answer.status === 'unknown') return 0.5
  const observed = answer.status === 'yes' ? 1 : 0
  return 0.5 + (observed - 0.5) * conf
}

/** Product over the needed resources. Assumes they are independent. */
export function pAll(hospital: EngineHospital, needed: readonly Resource[], now: number): number {
  return needed.reduce((product, resource) => {
    const answer = hospital.answers[resource]
    return product * pReady(answer, confidence(answer, resource, hospital.history, now))
  }, 1)
}

export function expectedMinutes(travelMinutes: number, probability: number): number {
  return travelMinutes + (1 - probability) * FAILED_TRANSFER_MINUTES
}

export interface Ranked<H extends EngineHospital> {
  hospital: H
  travelMinutes: number
  pAll: number
  expectedMinutes: number
}

export function rankHospitals<H extends EngineHospital>(
  hospitals: readonly H[],
  travel: (hospital: H) => number,
  needed: readonly Resource[],
  now: number,
): Ranked<H>[] {
  return hospitals
    .map((hospital) => {
      const travelMinutes = travel(hospital)
      const probability = pAll(hospital, needed, now)
      return {
        hospital,
        travelMinutes,
        pAll: probability,
        expectedMinutes: expectedMinutes(travelMinutes, probability),
      }
    })
    .sort(
      (a, b) => a.expectedMinutes - b.expectedMinutes || a.travelMinutes - b.travelMinutes,
    )
}

/** Mean confidence over all six resources. Display only: never used for ranking. */
export function overallConfidence(hospital: EngineHospital, now: number): number {
  const total = RESOURCES.reduce(
    (sum, r) => sum + confidence(hospital.answers[r], r, hospital.history, now),
    0,
  )
  return total / RESOURCES.length
}

/** Minutes until a call is allowed. Zero means it may be placed now. */
export function minutesUntilCallAllowed(
  lastCallAt: number | null,
  now: number,
  emergency = false,
): number {
  if (emergency || lastCallAt === null) return 0
  return Math.max(0, MIN_CALL_GAP_MINUTES - (now - lastCallAt))
}

export interface QueueEntry {
  hospitalId: string
  weakest: Resource
  confidence: number
  waitMinutes: number
}

/** Hospitals that need a new call: callable ones first, least certain first. */
export function callQueue(
  hospitals: readonly EngineHospital[],
  now: number,
  emergency = false,
): QueueEntry[] {
  return hospitals
    .map((h) => {
      const scored = RESOURCES.map((r) => ({
        resource: r,
        value: confidence(h.answers[r], r, h.history, now),
      }))
      const weakest = scored.reduce((min, s) => (s.value < min.value ? s : min))
      return {
        hospitalId: h.id,
        weakest: weakest.resource,
        confidence: weakest.value,
        waitMinutes: minutesUntilCallAllowed(h.lastCallAt, now, emergency),
      }
    })
    .filter((e) => e.confidence < RECALL_THRESHOLD)
    .sort((a, b) => a.waitMinutes - b.waitMinutes || a.confidence - b.confidence)
}
