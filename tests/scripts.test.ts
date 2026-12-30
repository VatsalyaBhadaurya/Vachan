import { describe, expect, it } from 'vitest'
import { heardSoFar, SCRIPTS } from '../src/data/scripts'
import { RESOURCES } from '../src/engine/config'
import { initialState, reducer } from '../src/state/reducer'
import type { SpokenAnswers } from '../src/data/hospitals'

describe('scripted replay', () => {
  it.each(SCRIPTS.map((s) => [s.id, s] as const))('%s covers all six resources', (_id, script) => {
    expect(Object.keys(heardSoFar(script.lines, script.lines.length)).sort()).toEqual([...RESOURCES].sort())
    expect(script.lines[0].text).toMatch(/AI|एआई/)
  })
  it('records unsure blood as unknown, not no, all the way to the map', () => {
    const script = SCRIPTS.find((s) => s.id === 'hinglish')!
    const record = heardSoFar(script.lines, script.lines.length) as SpokenAnswers
    expect(record.blood.status).toBe('unknown')
    const saved = reducer(initialState(), { type: 'saveRecord', id: script.hospitalId, record })
    expect(saved.hospitals.find((h) => h.id === script.hospitalId)!.answers.blood!.status).toBe('unknown')
  })
  it('keeps the correction made in the read-back', () => {
    const script = SCRIPTS.find((s) => s.id === 'english')!
    expect(heardSoFar(script.lines, script.lines.length).ventilator!.status).toBe('no')
  })
})
