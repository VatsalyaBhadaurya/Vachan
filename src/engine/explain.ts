import { confidence, pReady, type EngineHospital, type Ranked } from './confidence'
import type { Resource } from './config'
import { formatAge, RESOURCE_PHRASE } from '../lib/format'

type Named = EngineHospital & { short: string }

/** One sentence saying why the first-ranked hospital beats the nearest one. */
export function explainWinner(
  ranked: readonly Ranked<Named>[],
  needed: readonly Resource[],
  now: number,
): string {
  const winner = ranked[0]
  if (!winner) return ''
  if (needed.length === 0) return 'Nearest hospital, because no resources are selected.'

  const ready = (h: Named, r: Resource) =>
    pReady(h.answers[r], confidence(h.answers[r], r, h.history, now))
  const nearest = ranked.reduce((min, r) => (r.travelMinutes < min.travelMinutes ? r : min))

  if (winner.hospital.id === nearest.hospital.id) {
    const weakest = needed.reduce((min, r) =>
      ready(winner.hospital, r) < ready(winner.hospital, min) ? r : min,
    )
    const answer = winner.hospital.answers[weakest]
    const lead = `Nearest at ${winner.travelMinutes} minutes`
    return answer?.status === 'yes'
      ? `${lead}, and ${RESOURCE_PHRASE[weakest]} was confirmed ${formatAge(now - answer.askedAt)}.`
      : `${lead}, but ${RESOURCE_PHRASE[weakest]} is not confirmed there.`
  }

  const gap = (r: Resource) => ready(winner.hospital, r) - ready(nearest.hospital, r)
  const key = needed.reduce((max, r) => (gap(r) > gap(max) ? r : max))
  const extra = winner.travelMinutes - nearest.travelMinutes
  const other = nearest.hospital.short
  const lead =
    extra === 0
      ? `As close as ${other}`
      : `${extra} minute${extra === 1 ? '' : 's'} further than ${other}`

  const theirs = nearest.hospital.answers[key]
  const contrast = !theirs
    ? `${other} was never asked`
    : theirs.status === 'no'
      ? `${other} said no`
      : theirs.status === 'unknown'
        ? `${other} could not say`
        : `${other} last said yes ${formatAge(now - theirs.askedAt)}`

  const ours = winner.hospital.answers[key]
  return ours?.status === 'yes'
    ? `${lead}, but ${RESOURCE_PHRASE[key]} was confirmed ${formatAge(now - ours.askedAt)}; ${contrast}.`
    : `${lead}, but the better chance of ${RESOURCE_PHRASE[key]}; ${contrast}.`
}
