import { describe, expect, it } from 'vitest'
import { currentRanking, initialState, reducer, type Action, type State } from '../src/state/reducer'
import { explainWinner } from '../src/engine/explain'
import { EMERGENCIES, emergencyById, travelMinutes } from '../src/data/emergencies'

const run = (state: State, ...actions: Action[]) => actions.reduce(reducer, state)
const table = (s: State) =>
  currentRanking(s).map(
    (r) => `${r.hospital.short} ${r.travelMinutes} p=${r.pAll.toFixed(2)} e=${r.expectedMinutes.toFixed(1)}`,
  )

describe('emergency flow', () => {
  it.each(EMERGENCIES.map((e) => e.id))('%s: ranks, re-calls the top 3, re-ranks, confirms', (id) => {
    let s = run(initialState(), { type: 'emergencyOpen', emergency: id }, { type: 'emergencyRank' })
    const before = currentRanking(s)
    s = run(s, { type: 'emergencyRecall' })
    expect(s.ringing).toEqual(before.slice(0, 3).map((r) => r.hospital.id))
    s = run(s, { type: 'emergencyRecallDone' })
    expect(s.ringing).toEqual([])
    const after = currentRanking(s)
    if (process.env.SHOW) console.log(id, before.length, table(run(initialState(), { type: 'emergencyOpen', emergency: id })), table(s), explainWinner(after, s.emergency!.needed, s.now))
    // The recommendation should rest on an answer from this emergency.
    expect(after[0].hospital.lastCallAt).toBe(s.now)
    s = run(s, { type: 'emergencyConfirm', hospitalId: after[0].hospital.id })
    expect(s.emergency?.phase).toBe('confirmed')
  })

  it('cannot be confirmed before the re-call', () => {
    const s = run(
      initialState(),
      { type: 'emergencyOpen', emergency: 'childbirth' },
      { type: 'emergencyRank' },
      { type: 'emergencyConfirm', hospitalId: 'neelvan' },
    )
    expect(s.emergency?.confirmed).toBeNull()
  })
})

describe('guided demo story', () => {
  const ready = run(
    initialState(),
    { type: 'tick', minutes: 180 },
    { type: 'callStart', id: 'meghdhara' },
    { type: 'callDone', id: 'meghdhara' },
    { type: 'tick', minutes: 10 },
    { type: 'emergencyOpen', emergency: 'childbirth' },
    { type: 'emergencyRank' },
  )
  const end = run(ready, { type: 'emergencyRecall' }, { type: 'emergencyRecallDone' })

  it('has the nearest hospital lose to a further, freshly confirmed one', () => {
    if (process.env.SHOW) console.log(table(ready), table(end), explainWinner(currentRanking(end), end.emergency!.needed, end.now))
    const ranked = currentRanking(end)
    const { incident } = emergencyById('childbirth')
    const nearest = [...end.hospitals].sort(
      (a, b) => travelMinutes(a, incident) - travelMinutes(b, incident),
    )[0]
    expect(nearest.id).toBe('tarapath')
    expect(ranked[0].hospital.id).toBe('meghdhara')
    expect(explainWinner(ranked, end.emergency!.needed, end.now)).toMatch(
      /^15 minutes further than Tarapath, but blood was confirmed just now/,
    )
  })
})
