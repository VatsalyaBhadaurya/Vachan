import { rankHospitals, type Ranked } from '../engine/confidence'
import { RECALL_TOP_N, RESOURCES, type Resource } from '../engine/config'
import { emergencyById, travelMinutes, type EmergencyId } from '../data/emergencies'
import {
  seedHospitals,
  stamp,
  START_MINUTE,
  type Hospital,
  type SpokenAnswers,
} from '../data/hospitals'

export type Speed = 0 | 1 | 60

export type EmergencyPhase = 'setup' | 'ranked' | 'calling' | 'reranked' | 'confirmed'

export interface Emergency {
  type: EmergencyId
  needed: Resource[]
  phase: EmergencyPhase
  /** Set by the confirm button. Freezes the ranking. */
  confirmed: { hospitalId: string; at: number; byDemo: boolean } | null
}

export interface State {
  now: number
  speed: Speed
  hospitals: Hospital[]
  /** Hospitals whose phone is ringing. */
  ringing: string[]
  emergency: Emergency | null
}

export type Action =
  | { type: 'tick'; minutes: number }
  | { type: 'speed'; speed: Speed }
  | { type: 'callStart'; id: string }
  | { type: 'callDone'; id: string }
  | { type: 'saveRecord'; id: string; record: SpokenAnswers }
  | { type: 'emergencyOpen'; emergency: EmergencyId }
  | { type: 'emergencyToggle'; resource: Resource }
  | { type: 'emergencyRank' }
  | { type: 'emergencyRecall' }
  | { type: 'emergencyRecallDone' }
  | { type: 'emergencyConfirm'; hospitalId: string; byDemo?: boolean }
  | { type: 'emergencyClose' }
  | { type: 'restore'; state: State }

export const initialState = (): State => ({
  now: START_MINUTE,
  speed: 60,
  hospitals: seedHospitals(),
  ringing: [],
  emergency: null,
})

export function currentRanking(state: State): Ranked<Hospital>[] {
  const { emergency, hospitals } = state
  if (!emergency) return []
  const { incident } = emergencyById(emergency.type)
  return rankHospitals(
    hospitals,
    (h) => travelMinutes(h, incident),
    emergency.needed,
    emergency.confirmed?.at ?? state.now,
  )
}

const record = (state: State, id: string, answers: SpokenAnswers): Hospital[] =>
  state.hospitals.map((h) =>
    h.id === id ? { ...h, answers: stamp(answers, state.now), lastCallAt: state.now } : h,
  )

const answerCall = (state: State, id: string): State => {
  const hospital = state.hospitals.find((h) => h.id === id)
  if (!hospital || !state.ringing.includes(id)) return state
  return {
    ...state,
    hospitals: record(state, id, hospital.onRecall),
    ringing: state.ringing.filter((r) => r !== id),
  }
}

export function reducer(state: State, action: Action): State {
  const e = state.emergency
  switch (action.type) {
    case 'tick':
      return { ...state, now: state.now + action.minutes }
    case 'speed':
      return { ...state, speed: action.speed }
    case 'callStart':
      return state.ringing.includes(action.id)
        ? state
        : { ...state, ringing: [...state.ringing, action.id] }
    case 'callDone':
      return answerCall(state, action.id)
    case 'saveRecord':
      return { ...state, hospitals: record(state, action.id, action.record) }
    case 'emergencyOpen':
      return {
        ...state,
        // Slow the clock so ages stay readable while someone is deciding.
        speed: state.speed === 60 ? 1 : state.speed,
        emergency: {
          type: action.emergency,
          needed: [...emergencyById(action.emergency).needed],
          phase: 'setup',
          confirmed: null,
        },
      }
    case 'emergencyToggle': {
      if (!e || e.phase === 'calling') return state
      const on = !e.needed.includes(action.resource)
      const needed = RESOURCES.filter((r) =>
        r === action.resource ? on : e.needed.includes(r),
      )
      return { ...state, emergency: { ...e, needed, phase: 'setup', confirmed: null } }
    }
    case 'emergencyRank':
      return e && e.needed.length > 0
        ? { ...state, emergency: { ...e, phase: 'ranked', confirmed: null } }
        : state
    case 'emergencyRecall': {
      if (!e || (e.phase !== 'ranked' && e.phase !== 'reranked')) return state
      const top = currentRanking(state)
        .slice(0, RECALL_TOP_N)
        .map((r) => r.hospital.id)
      return {
        ...state,
        ringing: [...new Set([...state.ringing, ...top])],
        emergency: { ...e, phase: 'calling' },
      }
    }
    case 'emergencyRecallDone': {
      if (e?.phase !== 'calling') return state
      const answered = state.ringing.reduce(answerCall, state)
      return { ...answered, emergency: { ...e, phase: 'reranked' } }
    }
    case 'emergencyConfirm':
      return e?.phase === 'reranked'
        ? {
            ...state,
            emergency: {
              ...e,
              phase: 'confirmed',
              confirmed: { hospitalId: action.hospitalId, at: state.now, byDemo: action.byDemo ?? false },
            },
          }
        : state
    case 'emergencyClose':
      return {
        ...state,
        emergency: null,
        ringing: e?.phase === 'calling' ? [] : state.ringing,
      }
    case 'restore':
      return action.state
  }
}
