import type { Answer, Answers, EngineHospital } from '../engine/confidence'
import { RESOURCES, type Resource } from '../engine/config'

/** Simulated clock starts on day 1 at 09:00. Times are minutes since midnight, day 1. */
export const START_MINUTE = 9 * 60

export type SpokenAnswer = Omit<Answer, 'askedAt'>
export type SpokenAnswers = Record<Resource, SpokenAnswer>

export interface Hospital extends EngineHospital {
  name: string
  /** Short name used on the map and in sentences. */
  short: string
  code: string
  kind: string
  x: number
  y: number
  /** What the simulated operator says when VACHAN calls again. */
  onRecall: SpokenAnswers
}

export const DISTRICT = 'Neelvan district'

const yes = (quote: string, extra: Partial<SpokenAnswer> = {}): SpokenAnswer => ({
  status: 'yes',
  quote,
  ...extra,
})
const no = (quote: string): SpokenAnswer => ({ status: 'no', quote })
const unknown = (quote: string): SpokenAnswer => ({ status: 'unknown', quote })

export function stamp(answers: Partial<SpokenAnswers>, askedAt: number): Answers {
  return Object.fromEntries(
    RESOURCES.filter((r) => answers[r]).map((r) => [r, { ...answers[r]!, askedAt }]),
  )
}

const ALL_YES: SpokenAnswers = {
  icu_bed: yes('One ICU bed is free.'),
  ventilator: yes('Ventilator is available.'),
  blood: yes('We have O positive and B positive.', { groups: ['O+', 'B+'] }),
  anaesthetist: yes('Anaesthetist is here.', { arrivalMinutes: 0 }),
  surgeon: yes('Surgeon is on duty.', { arrivalMinutes: 0 }),
  oxygen: yes('Oxygen is fine.'),
}

interface Seed extends Omit<Hospital, 'answers' | 'lastCallAt'> {
  minutesAgo: number
  said: Partial<SpokenAnswers>
}

/** All names, places and histories are invented for this demo. */
const SEEDS: Seed[] = [
  {
    id: 'neelvan', name: 'Neelvan District Hospital', short: 'Neelvan', code: 'NE',
    kind: 'District hospital', x: 500, y: 345,
    history: { correct: 17, checked: 19 }, minutesAgo: 20,
    said: { ...ALL_YES, blood: no('Blood is finished since morning.') },
    onRecall: { ...ALL_YES, blood: no('Still no blood today.') },
  },
  {
    id: 'tarapath', name: 'Tarapath Community Health Centre', short: 'Tarapath', code: 'TA',
    kind: 'Community health centre', x: 250, y: 185,
    history: { correct: 3, checked: 6 }, minutesAgo: 150,
    said: {
      ...ALL_YES,
      icu_bed: no('We have no ICU here.'),
      ventilator: no('No ventilator.'),
    },
    onRecall: {
      ...ALL_YES,
      icu_bed: no('We have no ICU here.'),
      ventilator: no('No ventilator.'),
      blood: unknown('The store is locked, I cannot say.'),
    },
  },
  {
    id: 'ujaliban', name: "Ujaliban Women's Hospital", short: 'Ujaliban', code: 'UJ',
    kind: "Women's hospital", x: 130, y: 470,
    history: { correct: 12, checked: 14 }, minutesAgo: 70,
    said: { ...ALL_YES, ventilator: unknown('Not sure about the ventilator.') },
    onRecall: {
      ...ALL_YES,
      ventilator: unknown('Not sure about the ventilator.'),
      anaesthetist: no('The anaesthetist has left for the day.'),
    },
  },
  {
    id: 'sonpankh', name: 'Sonpankh Trauma Centre', short: 'Sonpankh', code: 'SO',
    kind: 'Trauma centre', x: 775, y: 185,
    history: { correct: 16, checked: 18 }, minutesAgo: 8,
    said: ALL_YES,
    onRecall: { ...ALL_YES, icu_bed: no('The last ICU bed was just taken.') },
  },
  {
    id: 'meghdhara', name: 'Meghdhara Hospital', short: 'Meghdhara', code: 'ME',
    kind: 'General hospital', x: 560, y: 540,
    history: { correct: 14, checked: 15 }, minutesAgo: 240,
    said: ALL_YES,
    onRecall: ALL_YES,
  },
  {
    id: 'kanakvan', name: 'Kanakvan Medical College Hospital', short: 'Kanakvan', code: 'KA',
    kind: 'Teaching hospital', x: 860, y: 440,
    history: { correct: 25, checked: 27 }, minutesAgo: 45,
    said: ALL_YES,
    onRecall: ALL_YES,
  },
  {
    id: 'nadikor', name: 'Nadikor Rural Hospital', short: 'Nadikor', code: 'NA',
    kind: 'Rural hospital', x: 315, y: 620,
    history: { correct: 2, checked: 5 }, minutesAgo: 400,
    said: {
      icu_bed: no('No ICU.'),
      blood: unknown('I would have to check.'),
      surgeon: yes('Surgeon can come.', { arrivalMinutes: 40 }),
      oxygen: yes('Cylinders are there.'),
    },
    onRecall: {
      ...ALL_YES,
      icu_bed: no('No ICU.'),
      ventilator: no('No ventilator.'),
      blood: no('No blood here.'),
      anaesthetist: no('No anaesthetist.'),
      surgeon: yes('He is on call, forty minutes.', { arrivalMinutes: 40 }),
    },
  },
  {
    id: 'jugnughat', name: 'Jugnughat Hospital', short: 'Jugnughat', code: 'JU',
    kind: 'General hospital', x: 535, y: 110,
    history: { correct: 8, checked: 11 }, minutesAgo: 130,
    said: {
      ...ALL_YES,
      icu_bed: no('ICU is full.'),
      ventilator: no('Both are in use.'),
      anaesthetist: unknown('I have not seen him today.'),
    },
    onRecall: { ...ALL_YES, icu_bed: no('ICU is full.'), ventilator: no('Both are in use.') },
  },
]

export function seedHospitals(): Hospital[] {
  return SEEDS.map(({ minutesAgo, said, ...h }) => ({
    ...h,
    answers: stamp(said, START_MINUTE - minutesAgo),
    lastCallAt: START_MINUTE - minutesAgo,
  }))
}
