import { useEffect, useRef, useState } from 'react'
import { AnswerRows } from '../components/CallParts'
import { DistrictMap } from '../components/DistrictMap'
import { Phone } from '../components/Phone'
import { Photo } from '../components/Photo'
import { EMERGENCIES, type EmergencyId } from '../data/emergencies'
import { FACTS, TESTIMONY } from '../data/evidence'
import { PHOTOS } from '../data/photos'
import { FAILED_TRANSFER_MINUTES } from '../engine/config'
import { confidence, rankHospitals, type EngineHospital } from '../engine/confidence'
import { percent } from '../lib/format'
import { goToStep, markStep } from '../lib/journey'
import { useCall } from '../lib/useCall'
import { go } from '../lib/useRoute'
import { useStore } from '../state/store'

const HERO_HOSPITAL = 'ujaliban'
/** The hero is treated like one hospital answer with a very short half-life. */
const HERO_HALF_LIFE_SECONDS = 25

export function HomeScreen({ onDemo }: { onDemo: () => void }) {
  useEffect(() => window.scrollTo(0, 0), [])
  return (
    <>
      <Hero onDemo={onDemo} />
      <Choice />
      <District onDemo={onDemo} />
      <Evidence />
      <Honest />
    </>
  )
}

function Hero({ onDemo }: { onDemo: () => void }) {
  const { state } = useStore()
  const call = useCall(HERO_HOSPITAL)
  const [age, setAge] = useState(0)
  const started = call.phase === 'connecting' || call.phase === 'active'
  const showRecord = started || call.phase === 'ended'
  const saved = state.hospitals.find((h) => h.id === call.savedTo)

  useEffect(() => {
    setAge(0)
    if (started) return
    const id = window.setInterval(() => setAge((a) => a + 1), 1000)
    return () => window.clearInterval(id)
  }, [started])

  const trust = 0.5 ** (age / HERO_HALF_LIFE_SECONDS)

  return (
    <section
      className="hero"
      style={{ background: `color-mix(in oklab, #ffb524 ${Math.round(trust * 100)}%, #b4c0bf)` }}
      aria-labelledby="hero-title"
    >
      <div className="mx-auto grid max-w-[1280px] items-start gap-x-12 gap-y-8 px-4 pb-14 pt-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:pt-24">
        <div className="contents min-w-0 lg:block lg:pt-6">
          <h1 id="hero-title" className="display order-1">
            Nearest is not the same as ready.
          </h1>
          {showRecord ? (
            <div className="order-4 w-full max-w-[520px] rounded-2xl bg-panel p-5 lg:mt-6">
              <h2 className="text-xl font-bold">What VACHAN is writing down</h2>
              <AnswerRows record={call.record} />
              {saved ? (
                <p className="mt-3" role="status">
                  Read-back confirmed. {saved.short} just became the freshest hospital on the map.{' '}
                  <a className="link" href="#/map">See it on the map</a>
                </p>
              ) : (
                <p className="mt-3 text-sm text-muted">Only your own words count. If you sound unsure, it writes “unknown”, never “no”.</p>
              )}
              {call.phase === 'ended' && (
                <button type="button" className="btn btn-primary mt-4" onClick={() => goToStep('choose')}>Next: where would you send her?</button>
              )}
            </div>
          ) : (
            <>
              <div className="order-2 max-w-[46ch] lg:mt-6">
                <p className="text-lg sm:text-2xl">
                  VACHAN is an AI that phones hospitals, asks what they can treat right now, and trusts each answer a little less every minute.
                </p>
                <p className="mt-3 text-lg font-semibold">
                  Today you run the duty desk at a hospital, and it is calling you. Pick up.
                </p>
              </div>
              <button type="button" className="btn btn-outline order-4 justify-self-start lg:mt-7" onClick={onDemo}>
                Watch the one-minute demo instead
              </button>
            </>
          )}
          <p className="order-5 max-w-[52ch] lg:mt-8">
            {started ? (
              <>Someone picked up, so this page has its colour back.</>
            ) : (
              <>
                This page was last confirmed <strong>{age} second{age === 1 ? '' : 's'} ago</strong>. Trust left: <strong>{percent(trust)}</strong>. That is why it is losing its colour.
              </>
            )}
          </p>
        </div>
        <div className="order-3 w-full">
          <Phone call={call} hospitalName={state.hospitals.find((h) => h.id === HERO_HOSPITAL)!.name} />
        </div>
      </div>
    </section>
  )
}

type Option = EngineHospital & { travel: number; label: string }

/** The worked example from the engine tests: A is nearer, B was asked more recently. */
const options = (ageA: number): Option[] => [
  { id: 'A', label: 'Hospital A', travel: 15, history: { correct: 4, checked: 5 }, lastCallAt: null, answers: { blood: { status: 'yes', askedAt: -ageA } } },
  { id: 'B', label: 'Hospital B', travel: 30, history: { correct: 14, checked: 15 }, lastCallAt: null, answers: { blood: { status: 'yes', askedAt: -10 } } },
]

const ago = (m: number) => {
  if (m < 60) return `${m} minutes ago`
  const h = Math.floor(m / 60)
  const rest = m % 60
  return `${h} hour${h === 1 ? '' : 's'}${rest ? ` ${rest} min` : ''} ago`
}

function Choice() {
  const [picked, setPicked] = useState<string | null>(null)
  const [ageA, setAgeA] = useState(480)
  const pair = options(ageA)
  const ranked = rankHospitals(pair, (h) => h.travel, ['blood'], 0)
  const best = ranked[0].hospital.id
  const longest = 60

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6 lg:py-28" aria-labelledby="choice-title">
      <div className="grid items-start gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <div>
          <h2 id="choice-title" className="headline max-w-[18ch]">She needs blood. Where do you send the ambulance?</h2>
          <p className="mt-4 max-w-[60ch] text-lg text-muted">
            Both hospitals said yes when they were asked. One is twice as far. Choose before you read on.
          </p>
        </div>
        <Photo photo={PHOTOS.ambulance} sizes="(min-width: 768px) 420px, 92vw" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {pair.map((h) => {
          const r = ranked.find((x) => x.hospital.id === h.id)!
          const trust = confidence(h.answers.blood, 'blood', h.history, 0)
          const mine = picked === h.id
          return (
            <button
              key={h.id}
              type="button"
              aria-pressed={mine}
              onClick={() => {
                setPicked(h.id)
                markStep('choose')
              }}
              className={`choice text-left ${mine ? 'choice-on' : ''}`}
            >
              <span className="block text-2xl font-bold">{h.label}</span>
              <span className="mt-1 block text-lg">
                {h.travel} minutes away. Said yes to blood <strong>{ago(h.id === 'A' ? ageA : 10)}</strong>.
              </span>
              {picked && (
                <span className="mt-5 block">
                  <span className="flex h-4 gap-0.5" aria-hidden="true">
                    <span className="rounded-l bg-text" style={{ width: percent(h.travel / longest) }} />
                    <span className="hatch rounded-r" style={{ width: percent((r.expectedMinutes - h.travel) / longest) }} />
                  </span>
                  <span className="mt-2 block">
                    <strong className="text-xl">{r.expectedMinutes.toFixed(1)} minutes</strong> expected to treatment{best === h.id ? ', the better choice' : ''}.
                  </span>
                  <span className="block text-muted">
                    {h.travel} driving + {(r.expectedMinutes - h.travel).toFixed(1)} for the risk of being sent on. Trust in the answer: {percent(trust)}.
                  </span>
                </span>
              )}
            </button>
          )
        })}
      </div>

      {picked && (
        <div className="mt-8 max-w-[720px]" aria-live="polite">
          <p className="text-lg font-semibold">
            {ageA === 480
              ? picked === 'B'
                ? 'You drove past the nearer hospital, and you were right.'
                : 'A is closer. But its answer is eight hours old, and blood runs out.'
              : best === 'A'
                ? 'With an answer this fresh, the nearer hospital wins.'
                : 'The answer is now too old. The further hospital wins.'}
          </p>
          <label className="mt-5 block">
            <span className="block">
              Now drag: how long ago did Hospital A say yes? <strong>{ago(ageA)}</strong>
            </span>
            <input
              type="range"
              min={10}
              max={720}
              step={10}
              value={ageA}
              aria-valuetext={ago(ageA)}
              onChange={(e) => setAgeA(Number(e.target.value))}
              className="range mt-3 w-full"
            />
          </label>
          <p className="mt-3 text-sm text-muted">
            An example, not a result. It uses VACHAN’s real formula with assumed numbers, including {FAILED_TRANSFER_MINUTES} minutes lost when a hospital cannot treat. <a className="link" href="#/how">See the formula</a>
          </p>
          <button
            type="button"
            className="btn btn-primary mt-5"
            onClick={() => document.getElementById('district-title')?.scrollIntoView({ block: 'center' })}
          >
            Next: run a whole district
          </button>
        </div>
      )}
    </section>
  )
}

function District({ onDemo }: { onDemo: () => void }) {
  const { state, dispatch } = useStore()
  const start = (id: EmergencyId) => {
    dispatch({ type: 'emergencyOpen', emergency: id })
    dispatch({ type: 'emergencyRank' })
    go('emergency')
  }
  return (
    <section className="night bg-ink text-text" aria-labelledby="district-title">
      <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:py-28">
        <DistrictMap hospitals={state.hospitals} now={state.now} ringing={state.ringing} onSelect={() => go('map')} />
        <div>
          <h2 id="district-title" className="headline">Now run a whole district.</h2>
          <p className="mt-4 text-lg text-muted">
            Eight hospitals. Each ring holds six answers, and it thins and turns grey as they age. Start an emergency, and VACHAN rings the best three again before it recommends one.
          </p>
          <div className="mt-7 grid gap-2 sm:grid-cols-2">
            {EMERGENCIES.map((e) => (
              <button key={e.id} type="button" className="btn justify-start text-left" onClick={() => start(e.id)}>
                {e.label}
              </button>
            ))}
          </div>
          <p className="mt-6">
            <button type="button" className="link" onClick={onDemo}>Or let the demo drive for a minute</button>
          </p>
        </div>
      </div>
    </section>
  )
}

function Evidence() {
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && markStep('why'), { rootMargin: '-45% 0px' })
    watch.observe(section.current!)
    return () => watch.disconnect()
  }, [])
  return (
    <section ref={section} className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6 lg:py-28" aria-labelledby="why-title">
      <h2 id="why-title" className="sr-only">Why this matters</h2>
      <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-2">
        <figure>
          <blockquote cite={TESTIMONY.url} className="display quote">“{TESTIMONY.quote}”</blockquote>
          <figcaption className="mt-6 max-w-[62ch] text-lg">
            {TESTIMONY.context}
            <a className="link mt-2 block text-base" href={TESTIMONY.url} target="_blank" rel="noreferrer">{TESTIMONY.source}</a>
          </figcaption>
        </figure>
        <Photo photo={PHOTOS.mother} sizes="(min-width: 1024px) 600px, 92vw" />
      </div>

      <h2 className="headline mt-20">The gap is already documented.</h2>
      <dl className="mt-6">
        {FACTS.map((f) => (
          <div key={f.text} className="grid gap-x-8 border-t border-line gap-y-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)_300px]">
            <dt className="figure">{f.figure}</dt>
            <dd className="max-w-[62ch] text-lg">
              {f.text}
              <a className="link mt-1 block text-base" href={f.url} target="_blank" rel="noreferrer">{f.source}</a>
            </dd>
            {f.photo && (
              <dd className="sm:col-start-2 lg:col-start-3">
                <Photo photo={f.photo} sizes="(min-width: 1024px) 300px, 92vw" className="photo-small" />
              </dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  )
}

function Honest() {
  return (
    <section className="hero-flat" aria-labelledby="honest-title">
      <div className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6 lg:py-24">
        <h2 id="honest-title" className="headline max-w-[20ch]">What we can promise, and what we cannot yet.</h2>
        <div className="mt-8 grid gap-x-12 gap-y-8 text-lg md:grid-cols-2">
          <div>
            <h3 className="text-xl font-bold">Working today, in this demo</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>A short call in Hindi, English or a mix of both.</li>
              <li>A record that keeps “unknown” apart from “no”.</li>
              <li>Trust that fades at a different speed for each resource.</li>
              <li>A recommendation that explains itself and waits for a person.</li>
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-bold">Not proven yet</h3>
            <p className="mt-3">
              VACHAN has not been used in a real hospital, so we have no numbers for time or lives saved. The next step is a pilot with 20 consenting hospitals. It would measure how often answers are right, how fast they go stale, and how many minutes a better first choice saves.
            </p>
            <a className="btn btn-primary mt-5" href="#/how">Read the pilot plan</a>
          </div>
        </div>
        <p className="mt-14 border-t border-text/30 pt-5">
          Every hospital, call and patient in the demo is invented. Only the photos and the cited research are real. VACHAN does not diagnose or suggest treatment. In a real emergency, call your local emergency number.
        </p>
      </div>
    </section>
  )
}
