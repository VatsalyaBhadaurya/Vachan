import { describe, expect, it } from 'vitest'
import {
  callQueue,
  confidence,
  expectedMinutes,
  minutesUntilCallAllowed,
  pAll,
  pReady,
  rankHospitals,
  reliability,
  type EngineHospital,
} from '../src/engine/confidence'
import { HALF_LIFE_MINUTES, RESOURCES } from '../src/engine/config'

const NOW = 1000
const H80 = { correct: 4, checked: 5 } // 8 / 10
const H90 = { correct: 14, checked: 15 } // 18 / 20

const make = (id: string, over: Partial<EngineHospital> = {}): EngineHospital => ({
  id,
  history: H90,
  answers: {},
  lastCallAt: null,
  ...over,
})

describe('required case: hospital A versus hospital B, blood only', () => {
  const a = make('A', { history: H80, answers: { blood: { status: 'yes', askedAt: NOW - 480 } } })
  const b = make('B', { history: H90, answers: { blood: { status: 'yes', askedAt: NOW - 10 } } })
  const ranked = rankHospitals([a, b], (h) => (h.id === 'A' ? 15 : 30), ['blood'], NOW)

  it('ranks B first although A is nearer', () => {
    expect(ranked.map((r) => r.hospital.id)).toEqual(['B', 'A'])
  })
  it('gives A 39.0 and B 33.8 expected minutes', () => {
    expect(ranked[1].expectedMinutes).toBeCloseTo(39.0, 1)
    expect(ranked[0].expectedMinutes).toBeCloseTo(33.8, 1)
  })
})

describe('reliability', () => {
  it('starts at 0.8 with no history', () => {
    expect(reliability({ correct: 0, checked: 0 })).toBeCloseTo(0.8)
  })
  it('moves with the record', () => {
    expect(reliability(H90)).toBeCloseTo(0.9)
    expect(reliability({ correct: 0, checked: 15 })).toBeCloseTo(0.2)
  })
})

describe('confidence', () => {
  it.each(RESOURCES)('halves after one half-life for %s', (r) => {
    const fresh = confidence({ status: 'yes', askedAt: NOW }, r, H90, NOW)
    const later = confidence({ status: 'yes', askedAt: NOW }, r, H90, NOW + HALF_LIFE_MINUTES[r])
    expect(fresh).toBeCloseTo(0.9)
    expect(later).toBeCloseTo(0.45)
  })
  it('is zero when unknown or never asked', () => {
    expect(confidence({ status: 'unknown', askedAt: NOW }, 'blood', H90, NOW)).toBe(0)
    expect(confidence(undefined, 'blood', H90, NOW)).toBe(0)
  })
  it('fades a "no" as well as a "yes"', () => {
    expect(confidence({ status: 'no', askedAt: NOW - 240 }, 'blood', H90, NOW)).toBeCloseTo(0.45)
  })
})

describe('pReady', () => {
  it('sits at 0.5 for unknown and never asked', () => {
    expect(pReady({ status: 'unknown', askedAt: NOW }, 0)).toBe(0.5)
    expect(pReady(undefined, 0)).toBe(0.5)
  })
  it('moves up for yes and down for no', () => {
    expect(pReady({ status: 'yes', askedAt: NOW }, 0.8)).toBeCloseTo(0.9)
    expect(pReady({ status: 'no', askedAt: NOW }, 0.8)).toBeCloseTo(0.1)
  })
})

describe('pAll and expectedMinutes', () => {
  it('multiplies over the needed resources only', () => {
    const h = make('X', {
      answers: { blood: { status: 'yes', askedAt: NOW }, icu_bed: { status: 'no', askedAt: NOW } },
    })
    expect(pAll(h, ['blood'], NOW)).toBeCloseTo(0.95)
    expect(pAll(h, ['blood', 'surgeon'], NOW)).toBeCloseTo(0.475)
    expect(pAll(h, ['blood', 'icu_bed'], NOW)).toBeCloseTo(0.95 * 0.05)
  })
  it('adds the assumed cost of a failed transfer', () => {
    expect(expectedMinutes(20, 1)).toBe(20)
    expect(expectedMinutes(20, 0)).toBe(80)
  })
})

describe('call queue', () => {
  const all = (askedAt: number) =>
    Object.fromEntries(RESOURCES.map((r) => [r, { status: 'yes' as const, askedAt }]))

  it('leaves a fresh hospital alone', () => {
    expect(callQueue([make('X', { answers: all(NOW), lastCallAt: NOW })], NOW)).toEqual([])
  })
  it('queues once any answer drops below 0.6', () => {
    const [entry] = callQueue([make('X', { answers: all(NOW - 40), lastCallAt: NOW - 40 })], NOW)
    expect(entry).toMatchObject({ hospitalId: 'X', weakest: 'icu_bed', waitMinutes: 0 })
  })
  it('makes a routine call wait 30 minutes, but not an emergency one', () => {
    expect(minutesUntilCallAllowed(NOW - 10, NOW)).toBe(20)
    expect(minutesUntilCallAllowed(NOW - 30, NOW)).toBe(0)
    expect(minutesUntilCallAllowed(NOW - 10, NOW, true)).toBe(0)
    expect(minutesUntilCallAllowed(null, NOW)).toBe(0)
  })
  it('puts callable hospitals before waiting ones', () => {
    const queue = callQueue(
      [make('waiting', { lastCallAt: NOW - 5 }), make('ready', { lastCallAt: NOW - 60 })],
      NOW,
    )
    expect(queue.map((q) => q.hospitalId)).toEqual(['ready', 'waiting'])
  })
})
