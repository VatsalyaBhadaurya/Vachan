import { useEffect, useRef, useState } from 'react'
import { AnswerTable } from '../components/AnswerTable'
import { DistrictMap } from '../components/DistrictMap'
import { ScreenTitle } from '../components/ScreenTitle'
import { callQueue, minutesUntilCallAllowed, overallConfidence, reliability } from '../engine/confidence'
import { RECALL_THRESHOLD, RESOURCES } from '../engine/config'
import { percent, RESOURCE_LABEL } from '../lib/format'
import { useStore } from '../state/store'

export function MapScreen({ locked }: { locked: boolean }) {
  const { state, placeCall } = useStore()
  const { hospitals, now, ringing } = state
  const [selectedId, setSelectedId] = useState(() =>
    locked
      ? 'meghdhara'
      : hospitals.reduce((last, h) => ((h.lastCallAt ?? 0) > (last.lastCallAt ?? 0) ? h : last)).id,
  )
  const selected = hospitals.find((h) => h.id === selectedId)!
  const mapArea = useRef<HTMLDivElement>(null)
  // During the guided demo the whole map must stay visible above the caption bar.
  useEffect(() => {
    if (locked) mapArea.current?.scrollIntoView({ block: 'start' })
  }, [locked])
  const queue = callQueue(hospitals, now)
  const wait = minutesUntilCallAllowed(selected.lastCallAt, now)
  const selectedRinging = ringing.includes(selected.id)

  return (
    <>
      <ScreenTitle title="Who can treat a patient right now?">
        Each ring is what a hospital last told VACHAN. Bright means recently confirmed. As the answer ages, the ring thins and turns grey.
      </ScreenTitle>
      <div ref={mapArea} className="grid scroll-mt-12 gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(320px,1fr)]">
        <div className="min-w-0">
          <DistrictMap
            hospitals={hospitals}
            now={now}
            ringing={ringing}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          <Legend />
        </div>

        <section className="panel self-start" aria-labelledby="selected-name">
          <label className="mb-3 block sm:hidden">
            <span className="text-sm text-muted">Hospital</span>
            <select
              className="mt-1 block min-h-11 w-full rounded-lg bg-raised px-3"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.code}: {h.name}, {percent(overallConfidence(h, now))}
                </option>
              ))}
            </select>
          </label>
          <h2 id="selected-name" className="text-xl font-bold">
            {selected.name}
          </h2>
          <p className="text-sm text-muted">
            {selected.kind}. Past answers correct {selected.history.correct} of {selected.history.checked} times (simulated), so reliability is {reliability(selected.history).toFixed(2)}.
          </p>
          <div className="mt-2">
            <AnswerTable hospital={selected} now={now} />
          </div>
          <button
            type="button"
            className="btn mt-3 w-full"
            disabled={locked || selectedRinging || wait > 0}
            onClick={() => placeCall(selected.id)}
          >
            {selectedRinging
              ? 'Ringing…'
              : wait > 0
                ? `Next routine call in ${Math.ceil(wait)} min`
                : 'Place simulated call'}
          </button>
        </section>
      </div>

      <section className="mt-6" aria-labelledby="queue-title">
        <h2 id="queue-title" className="text-xl font-bold">Call queue</h2>
        <p className="text-muted">
          A hospital joins when any answer falls below {percent(RECALL_THRESHOLD)} confidence. Routine calls to one hospital are at least 30 minutes apart.
        </p>
        {queue.length === 0 ? (
          <p className="mt-3">Every answer is fresh enough. No calls are due.</p>
        ) : (
          <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {queue.map((q) => {
              const h = hospitals.find((x) => x.id === q.hospitalId)!
              const isRinging = ringing.includes(h.id)
              return (
                <li key={h.id} className="flex items-center justify-between gap-3 border-b border-line py-2">
                  <span className="min-w-0">
                    <span className="font-semibold">{h.short}</span>
                    <span className="block text-sm text-muted">
                      {RESOURCE_LABEL[q.weakest]} at {percent(q.confidence)}
                    </span>
                  </span>
                  {isRinging ? (
                    <span className="text-sm">Ringing…</span>
                  ) : q.waitMinutes > 0 ? (
                    <span className="text-sm text-muted">Waits {Math.ceil(q.waitMinutes)} min</span>
                  ) : (
                    <button
                      type="button"
                      className="btn text-sm"
                      disabled={locked}
                      aria-label={`Place simulated call to ${h.name}`}
                      onClick={() => {
                        setSelectedId(h.id)
                        placeCall(h.id)
                      }}
                    >
                      Call now
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}

function Legend() {
  return (
    <div className="mt-3 space-y-1.5 text-sm text-muted">
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
        <LegendItem label="Fresh answer"><path d="M2 8H34" stroke="var(--color-fresh)" strokeWidth="11" /></LegendItem>
        <LegendItem label="Old answer"><path d="M2 8H34" stroke="var(--color-stale)" strokeWidth="4" /></LegendItem>
        <LegendItem label="Said no"><path d="M2 8H34" stroke="var(--color-stale)" strokeWidth="4" /><path d="m13 3 10 10m0-10L13 13" stroke="var(--color-text)" strokeWidth="2.5" /></LegendItem>
        <LegendItem label="Unknown or never asked"><path d="M2 8H34" stroke="var(--color-stale)" strokeWidth="3" strokeDasharray="2 5" /></LegendItem>
      </ul>
      <p>
        Clockwise from the top: {RESOURCES.map((r) => RESOURCE_LABEL[r]).join(', ')}. The number is their average confidence.
      </p>
    </div>
  )
}

function LegendItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <svg viewBox="0 0 36 16" width="36" height="16" fill="none" aria-hidden="true">{children}</svg>
      {label}
    </li>
  )
}
