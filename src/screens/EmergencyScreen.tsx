import { useEffect, useRef } from 'react'
import { DistrictMap } from '../components/DistrictMap'
import { ScreenTitle } from '../components/ScreenTitle'
import { EMERGENCIES, emergencyById } from '../data/emergencies'
import type { Hospital } from '../data/hospitals'
import { FAILED_TRANSFER_MINUTES, RECALL_TOP_N, RESOURCES, type Resource } from '../engine/config'
import type { Ranked } from '../engine/confidence'
import { explainWinner } from '../engine/explain'
import { formatAge, formatClock, percent, RESOURCE_LABEL, STATUS_GLYPH, STATUS_LABEL } from '../lib/format'
import { markStep } from '../lib/journey'
import { prefersReducedMotion, useFlip } from '../lib/useFlip'
import { currentRanking } from '../state/reducer'
import { useStore } from '../state/store'

export function EmergencyScreen({ locked }: { locked: boolean }) {
  const { state, dispatch } = useStore()
  const { emergency, hospitals, ringing } = state
  const results = useRef<HTMLDivElement>(null)
  const phase = emergency?.phase
  const now = emergency?.confirmed?.at ?? state.now
  const ranking = phase && phase !== 'setup' ? currentRanking(state) : []
  const ranks = Object.fromEntries(ranking.map((r, i) => [r.hospital.id, i + 1]))
  const type = emergency && emergencyById(emergency.type)

  useEffect(() => {
    if (phase === 'ranked') {
      results.current?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    }
  }, [phase])
  useEffect(() => {
    if (phase === 'confirmed' && !locked) markStep('emergency')
  }, [phase, locked])

  return (
    <>
      <ScreenTitle title="Where will treatment start soonest?">
        The nearest hospital is not always the answer. VACHAN weighs travel time against the chance that everything needed is ready. A person makes the final call.
      </ScreenTitle>

      <fieldset disabled={locked || phase === 'calling'}>
        <legend className="mb-2 font-semibold">What is the emergency?</legend>
        <div className="flex flex-wrap gap-2">
          {EMERGENCIES.map((e) => (
            <button
              key={e.id}
              type="button"
              className={`btn ${emergency?.type === e.id ? 'btn-primary' : ''}`}
              aria-pressed={emergency?.type === e.id}
              onClick={() => dispatch({ type: 'emergencyOpen', emergency: e.id })}
            >
              {e.label}
            </button>
          ))}
        </div>

        {emergency && (
          <div className="mt-5">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 className="font-semibold">Resources needed</h2>
              <p className="text-sm text-muted">Illustrative, needs clinician review. This demo tracks only these six.</p>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
              {RESOURCES.map((r) => (
                <label key={r} className="flex min-h-11 cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-5 accent-[var(--color-text)]"
                    checked={emergency.needed.includes(r)}
                    onChange={() => dispatch({ type: 'emergencyToggle', resource: r })}
                  />
                  {RESOURCE_LABEL[r]}
                </label>
              ))}
              {phase === 'setup' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={emergency.needed.length === 0}
                  onClick={() => dispatch({ type: 'emergencyRank' })}
                >
                  Rank hospitals
                </button>
              )}
            </div>
            {emergency.needed.length === 0 && <p>Select at least one resource to rank hospitals.</p>}
          </div>
        )}
      </fieldset>

      <div ref={results} className="mt-6 grid scroll-mt-14 items-start gap-5 lg:grid-cols-2">
        <div className="min-w-0 lg:order-2 lg:sticky lg:top-14">
          <DistrictMap
            hospitals={hospitals}
            now={now}
            ringing={ringing}
            incident={type?.incident}
            ranks={ranks}
            routeTo={emergency?.confirmed?.hospitalId}
          />
        </div>
        <div className="min-w-0 lg:order-1">
          {ranking.length === 0 ? (
            <p className="panel text-muted">
              {emergency
                ? 'Check the list above, then rank the hospitals.'
                : 'Choose an emergency to begin. All four are simulated.'}
            </p>
          ) : (
            <>
              <Decision ranking={ranking} needed={emergency!.needed} now={now} locked={locked} />
              <RankList ranking={ranking} needed={emergency!.needed} now={now} ringing={ringing} />
              <p className="mt-3 text-sm text-muted">
                Expected minutes = travel + chance something is missing × {FAILED_TRANSFER_MINUTES}. The chance multiplies the needed resources together, which assumes they are independent. Travel times are simulated.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  )
}

function Decision({ ranking, needed, now, locked }: {
  ranking: Ranked<Hospital>[]
  needed: Resource[]
  now: number
  locked: boolean
}) {
  const { state, dispatch } = useStore()
  const { phase, confirmed } = state.emergency!
  const top = ranking[0]
  const names = ranking.slice(0, RECALL_TOP_N).map((r) => r.hospital.short)

  return (
    <section className="panel mb-4" aria-live="polite">
      {phase === 'ranked' && (
        <>
          <h2 className="text-xl font-bold">Ranked on what we last heard</h2>
          <p className="mt-1 text-muted">Some answers are old. Next, VACHAN rings {names.join(', ')} again.</p>
        </>
      )}
      {phase === 'calling' && (
        <>
          <h2 className="text-xl font-bold">Ringing the top {RECALL_TOP_N} again</h2>
          <p className="mt-1 text-muted">Simulated calls. An emergency overrides the 30-minute wait between calls.</p>
        </>
      )}
      {phase === 'reranked' && (
        <>
          <h2 className="text-xl font-bold">Best option: {top.hospital.name}</h2>
          <p className="mt-1 text-lg">{explainWinner(ranking, needed, now)}</p>
          {top.pAll < 0.5 && (
            <p className="mt-2 font-semibold">
              Low certainty: the chance that everything needed is ready is only {percent(top.pAll)}.
            </p>
          )}
          <p className="mt-2 text-muted">This is a suggestion. A person must confirm with the hospital before the route appears.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => dispatch({ type: 'emergencyConfirm', hospitalId: top.hospital.id })}
            >
              Confirm with hospital
            </button>
            {!locked && (
              <button type="button" className="btn" onClick={() => dispatch({ type: 'emergencyRecall' })}>
                Ring top {RECALL_TOP_N} again
              </button>
            )}
          </div>
        </>
      )}
      {phase === 'confirmed' && confirmed && (
        <>
          <h2 className="text-xl font-bold">✓ {confirmed.byDemo ? 'Confirmed by the demo, in place of a person' : `Confirmed by you at ${formatClock(confirmed.at)}`}</h2>
          <p className="mt-1 text-lg">
            Route to {top.hospital.name}: {top.travelMinutes} minutes.
          </p>
          <p className="mt-1">{explainWinner(ranking, needed, now)}</p>
          <p className="mt-1 text-sm text-muted">Simulated confirmation and route. Nobody was called.</p>
        </>
      )}
    </section>
  )
}

function RankList({ ranking, needed, now, ringing }: {
  ranking: Ranked<Hospital>[]
  needed: Resource[]
  now: number
  ringing: string[]
}) {
  const row = useFlip(ranking.map((r) => r.hospital.id))
  const longest = Math.max(...ranking.map((r) => r.expectedMinutes))
  const nearest = ranking.reduce((min, r) => (r.travelMinutes < min.travelMinutes ? r : min))

  return (
    <ol className="space-y-2" aria-label="Hospitals ranked by expected minutes to treatment">
      {ranking.map((r, i) => {
        const h = r.hospital
        const risk = r.expectedMinutes - r.travelMinutes
        return (
          <li key={h.id} ref={row(h.id)} className={`rounded-lg p-3 ${i === 0 ? 'bg-raised' : 'bg-panel'}`}>
            <div className="flex items-baseline gap-3">
              <span className="w-5 text-lg font-bold">{i + 1}</span>
              <span className="min-w-0 flex-1 font-semibold">
                {h.short}
                {h.id === nearest.hospital.id && <span className="font-normal text-muted"> (nearest)</span>}
                {ringing.includes(h.id) && <span className="font-normal"> Ringing…</span>}
              </span>
              <span className="whitespace-nowrap">
                <span className="text-lg font-bold">{Math.round(r.expectedMinutes)}</span> min expected
              </span>
            </div>
            <div className="mt-1.5 flex h-2.5 gap-0.5 pl-8" aria-hidden="true">
              <span className="rounded-l bg-text" style={{ width: `${(r.travelMinutes / longest) * 100}%` }} />
              <span
                className="hatch rounded-r"
                style={{ width: `${(risk / longest) * 100}%` }}
              />
            </div>
            <p className="mt-1 pl-8 text-sm text-muted">
              {r.travelMinutes} travel + {risk.toFixed(0)} risk. {percent(r.pAll)} chance all is ready.
            </p>
            {i < RECALL_TOP_N && (
              <ul className="mt-1 flex flex-wrap gap-x-4 pl-8 text-sm">
                {needed.map((n) => {
                  const a = h.answers[n]
                  const s = a?.status ?? 'never'
                  return (
                    <li key={n}>
                      <span aria-hidden="true">{STATUS_GLYPH[s]} </span>
                      {RESOURCE_LABEL[n]}: {STATUS_LABEL[s].toLowerCase()}
                      {a && <span className="text-muted">, {formatAge(now - a.askedAt)}</span>}
                      {a?.arrivalMinutes ? `, arrives in ${a.arrivalMinutes} min` : ''}
                    </li>
                  )
                })}
              </ul>
            )}
          </li>
        )
      })}
    </ol>
  )
}
