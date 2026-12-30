import type { Resource } from '../engine/config'

export type EmergencyId = 'childbirth' | 'trauma' | 'stroke' | 'snakebite'

export interface EmergencyType {
  id: EmergencyId
  label: string
  /** Illustrative only. Needs clinician review. */
  needed: Resource[]
  incident: { x: number; y: number }
}

export const EMERGENCIES: EmergencyType[] = [
  {
    id: 'childbirth',
    label: 'Bleeding after childbirth',
    needed: ['blood', 'anaesthetist', 'surgeon'],
    incident: { x: 330, y: 305 },
  },
  {
    id: 'trauma',
    label: 'Road trauma',
    needed: ['icu_bed', 'blood', 'anaesthetist', 'surgeon'],
    incident: { x: 690, y: 300 },
  },
  {
    id: 'stroke',
    label: 'Stroke',
    needed: ['icu_bed', 'ventilator', 'oxygen'],
    incident: { x: 420, y: 480 },
  },
  {
    id: 'snakebite',
    label: 'Snakebite',
    needed: ['icu_bed', 'ventilator', 'oxygen'],
    incident: { x: 180, y: 330 },
  },
]

export const emergencyById = (id: EmergencyId) => EMERGENCIES.find((e) => e.id === id)!

/** Simulated travel time: straight-line map distance, 12 map units to the minute. */
export function travelMinutes(
  hospital: { x: number; y: number },
  incident: { x: number; y: number },
): number {
  return Math.round(Math.hypot(hospital.x - incident.x, hospital.y - incident.y) / 12)
}
