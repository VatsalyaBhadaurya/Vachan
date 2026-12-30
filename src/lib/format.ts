import type { Status } from '../engine/confidence'
import type { Resource } from '../engine/config'

export const RESOURCE_LABEL: Record<Resource, string> = {
  icu_bed: 'ICU bed',
  ventilator: 'Ventilator',
  blood: 'Blood',
  anaesthetist: 'Anaesthetist',
  surgeon: 'Surgeon',
  oxygen: 'Oxygen',
}

/** For use inside a sentence. */
export const RESOURCE_PHRASE: Record<Resource, string> = {
  icu_bed: 'an ICU bed',
  ventilator: 'a ventilator',
  blood: 'blood',
  anaesthetist: 'an anaesthetist',
  surgeon: 'a surgeon',
  oxygen: 'oxygen',
}

export const STATUS_GLYPH: Record<Status | 'never', string> = {
  yes: '✓',
  no: '✕',
  unknown: '?',
  never: '–',
}

export const STATUS_LABEL: Record<Status | 'never', string> = {
  yes: 'Yes',
  no: 'No',
  unknown: 'Unknown',
  never: 'Never asked',
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`

export function formatAge(minutes: number): string {
  const m = Math.floor(minutes)
  if (m < 1) return 'just now'
  if (m < 120) return `${plural(m, 'minute')} ago`
  if (m < 48 * 60) return `${plural(Math.floor(m / 60), 'hour')} ago`
  return `${plural(Math.floor(m / 1440), 'day')} ago`
}

export function formatClock(minute: number): string {
  const m = Math.floor(minute)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`
}

export const formatDay = (minute: number) => `Day ${Math.floor(minute / 1440) + 1}`

export const percent = (v: number) => `${Math.round(v * 100)}%`
