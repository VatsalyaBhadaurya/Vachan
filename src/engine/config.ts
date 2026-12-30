/**
 * ILLUSTRATIVE ASSUMPTIONS, TO BE MEASURED IN A PILOT.
 *
 * Every number the confidence engine relies on lives in this file.
 * None of them comes from real hospital data.
 */
export const RESOURCES = [
  'icu_bed',
  'ventilator',
  'blood',
  'anaesthetist',
  'surgeon',
  'oxygen',
] as const

export type Resource = (typeof RESOURCES)[number]

export const HALF_LIFE_MINUTES: Record<Resource, number> = {
  icu_bed: 60,
  ventilator: 120,
  blood: 240,
  anaesthetist: 240,
  surgeon: 240,
  oxygen: 720,
}

/** reliability = (correct + PRIOR_CORRECT) / (checked + PRIOR_CHECKED) */
export const PRIOR_CORRECT = 4
export const PRIOR_CHECKED = 5

/** Assumed cost, in minutes, of arriving somewhere that cannot treat the patient. */
export const FAILED_TRANSFER_MINUTES = 60

/** Queue a new call when confidence in any answer falls below this. */
export const RECALL_THRESHOLD = 0.6

/** Minimum gap between routine calls to one hospital. An emergency overrides it. */
export const MIN_CALL_GAP_MINUTES = 30

/** How many of the top-ranked hospitals are called again in an emergency. */
export const RECALL_TOP_N = 3
