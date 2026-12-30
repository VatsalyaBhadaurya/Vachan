import { confidence, type Answer } from '../engine/confidence'
import { RESOURCES } from '../engine/config'
import type { Hospital } from '../data/hospitals'
import { formatAge, percent, RESOURCE_LABEL, STATUS_GLYPH, STATUS_LABEL } from '../lib/format'
import { freshColor } from './DistrictMap'

export function answerDetail(answer: Pick<Answer, 'groups' | 'arrivalMinutes'>): string {
  const parts: string[] = []
  if (answer.groups?.length) parts.push(answer.groups.join(', '))
  if (answer.arrivalMinutes) parts.push(`on call, ${answer.arrivalMinutes} min away`)
  return parts.join('; ')
}

export function AnswerTable({ hospital, now }: { hospital: Hospital; now: number }) {
  return (
    <ul className="divide-y divide-line">
      {RESOURCES.map((r) => {
        const answer = hospital.answers[r]
        const status = answer?.status ?? 'never'
        const conf = confidence(answer, r, hospital.history, now)
        const detail = answer && answerDetail(answer)
        return (
          <li key={r} className="py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{RESOURCE_LABEL[r]}</span>
              <span>
                <span aria-hidden="true">{STATUS_GLYPH[status]} </span>
                {STATUS_LABEL[status]}
                {detail && <span className="text-muted"> ({detail})</span>}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-3 text-sm text-muted">
              <span className="w-28 shrink-0">
                {answer ? formatAge(now - answer.askedAt) : 'No answer yet'}
              </span>
              <span className="h-1.5 flex-1 rounded-full bg-raised" aria-hidden="true">
                <span
                  className="block h-full rounded-full"
                  style={{ width: percent(conf), background: freshColor(conf) }}
                />
              </span>
              <span className="w-28 shrink-0 text-right">{percent(conf)} confidence</span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
