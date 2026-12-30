import { ScreenTitle } from '../components/ScreenTitle'
import {
  FAILED_TRANSFER_MINUTES,
  HALF_LIFE_MINUTES,
  MIN_CALL_GAP_MINUTES,
  PRIOR_CHECKED,
  PRIOR_CORRECT,
  RECALL_THRESHOLD,
  RESOURCES,
} from '../engine/config'
import { confidence, rankHospitals, reliability, type EngineHospital } from '../engine/confidence'
import { RESOURCE_LABEL } from '../lib/format'

const EXAMPLE: (EngineHospital & { travel: number; age: number })[] = [
  { id: 'A', travel: 15, age: 480, history: { correct: 4, checked: 5 }, lastCallAt: null, answers: { blood: { status: 'yes', askedAt: -480 } } },
  { id: 'B', travel: 30, age: 10, history: { correct: 14, checked: 15 }, lastCallAt: null, answers: { blood: { status: 'yes', askedAt: -10 } } },
]

const STEPS: [string, string, string][] = [
  ['reliability', `(correct + ${PRIOR_CORRECT}) / (checked + ${PRIOR_CHECKED})`, 'How often this hospital’s past answers proved right.'],
  ['confidence', 'reliability × 0.5 ^ (age / half-life)', 'Trust in one answer. It halves every half-life. Unknown or never asked is 0.'],
  ['pReady', '0.5 + (observed − 0.5) × confidence', 'Chance the resource is ready. Observed is 1 for yes, 0 for no. With no confidence this is a coin toss.'],
  ['pAll', 'product of pReady over the needed resources', 'Chance that everything needed is ready. This assumes the resources are independent.'],
  ['expectedMinutes', `travel + (1 − pAll) × ${FAILED_TRANSFER_MINUTES}`, `Lowest wins. ${FAILED_TRANSFER_MINUTES} minutes is the assumed cost of a failed transfer.`],
]

export function HowScreen() {
  const ranked = rankHospitals(EXAMPLE, (h) => h.travel, ['blood'], 0)
  return (
    <div className="max-w-[860px] space-y-10">
      <div>
        <ScreenTitle title="How it works">
          An answer is a promise with an expiry. VACHAN (वचन, “a promise”) records when each answer was given, then trusts it less every minute.
        </ScreenTitle>
        <dl className="divide-y divide-line">
          {STEPS.map(([name, formula, why]) => (
            <div key={name} className="grid gap-x-6 py-3 sm:grid-cols-[140px_1fr]">
              <dt className="font-bold">{name}</dt>
              <dd>
                <span className="font-semibold">{formula}</span>
                <span className="block text-muted">{why}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <section>
        <h2 className="text-xl font-bold">Why the nearer hospital can lose</h2>
        <p className="mt-1 text-muted">Worked example: the patient needs blood only.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead className="text-sm text-muted">
              <tr>
                {['Hospital', 'Travel', 'Said yes', 'Reliability', 'Confidence', 'Expected'].map((h) => (
                  <th key={h} scope="col" className="py-2 pr-4 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ranked.map(({ hospital: h, expectedMinutes }, i) => (
                <tr key={h.id}>
                  <th scope="row" className="py-2 pr-4">{h.id}{i === 0 && ' (ranks first)'}</th>
                  <td className="pr-4">{h.travel} min</td>
                  <td className="pr-4">{h.age} min ago</td>
                  <td className="pr-4">{reliability(h.history).toFixed(2)}</td>
                  <td className="pr-4">{confidence(h.answers.blood, 'blood', h.history, 0).toFixed(2)}</td>
                  <td className="font-bold">{expectedMinutes.toFixed(1)} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Assumptions</h2>
        <p className="mt-1 text-muted">Illustrative assumptions, to be measured in a pilot. None comes from real hospital data.</p>
        <dl className="mt-3 grid grid-cols-2 gap-x-8 sm:grid-cols-3">
          {RESOURCES.map((r) => (
            <div key={r} className="flex justify-between gap-2 border-b border-line py-2">
              <dt>{RESOURCE_LABEL[r]}</dt>
              <dd className="font-semibold">{HALF_LIFE_MINUTES[r]} min</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3">
          The table shows starting half-lives. A new call is queued when confidence falls below {RECALL_THRESHOLD}, with at least {MIN_CALL_GAP_MINUTES} minutes between routine calls to one hospital. An emergency overrides that wait.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold">Limits</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Everything here is simulated: the district, hospitals, histories, travel times and phone calls.</li>
          <li>It does not diagnose, suggest treatment or replace emergency services.</li>
          <li>Resources are treated as independent. In reality, a busy hospital often runs short of several at once.</li>
          <li>A yes for someone on call counts as a yes. The arrival time is shown but not added to the expected minutes.</li>
          <li>It asks whether blood is available, not whether the group matches the patient.</li>
          <li>Operators can be wrong, and speech recognition can mishear. The read-back reduces this but cannot remove it.</li>
          <li>The resource lists for each emergency are examples and need clinician review.</li>
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-bold">How we would test it: 20 consenting hospitals</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5">
          <li><strong>Agree the ground rules.</strong> Get written consent from 20 hospitals, ethics approval, and a named contact and call hours for each. Collect no patient data.</li>
          <li><strong>Call, and check.</strong> VACHAN calls on a schedule. Soon after a random sample of calls, a person checks the same resources on site or by phone.</li>
          <li><strong>Measure the fading.</strong> Compare answers with checks at different ages. Replace the assumed half-lives and reliability with measured ones.</li>
          <li><strong>Run silently.</strong> Record what VACHAN would have recommended next to what coordinators chose. It influences no decision at this stage.</li>
          <li><strong>Decide in the open.</strong> Set the pass marks before starting: how often answers were right, how often “unknown” was recorded correctly, seconds of staff time per call, and how many hospitals asked to stop. Publish the results either way.</li>
        </ol>
      </section>
    </div>
  )
}
