import { COMPANY } from '../data/company'
import { goToStep, nextStep, STEPS, useJourney } from '../lib/journey'

/** Closes every screen: what the visitor has tried, and the one thing to do next. */
export function JourneyStrip() {
  const seen = useJourney()
  const next = nextStep(seen)
  return (
    <section className="bg-raised" aria-labelledby="journey-title">
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <h2 id="journey-title" className="text-2xl font-bold">
            {next ? `You have tried ${seen.size} of ${STEPS.length}` : 'You have tried everything'}
          </h2>
          {next ? (
            <button type="button" className="btn btn-primary" onClick={() => goToStep(next.id)}>Next: {next.label}</button>
          ) : (
            <a className="btn btn-primary" href={`mailto:${COMPANY.email}?subject=VACHAN%20pilot`}>Talk to us about a pilot</a>
          )}
        </div>
        <ul className="mt-5 grid grid-cols-1 gap-x-6 min-[420px]:grid-cols-2 lg:grid-cols-6">
          {STEPS.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => goToStep(s.id)}
                className={`flex min-h-11 w-full items-center gap-2 border-t-4 pt-1 text-left font-semibold hover:underline ${seen.has(s.id) ? 'border-fresh' : 'border-line'}`}
              >
                <span aria-hidden="true" className="w-4">{seen.has(s.id) ? '✓' : ''}</span>
                {s.label}
                {seen.has(s.id) && <span className="sr-only"> (done)</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
