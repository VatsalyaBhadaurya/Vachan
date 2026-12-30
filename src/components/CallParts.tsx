import { useEffect, useRef } from 'react'
import { RESOURCES } from '../engine/config'
import type { SpokenAnswers } from '../data/hospitals'
import { RESOURCE_LABEL, STATUS_GLYPH, STATUS_LABEL } from '../lib/format'
import { answerDetail } from './AnswerTable'

export interface TranscriptLine {
  who: 'vachan' | 'operator'
  text: string
  gloss?: string
}

const BARS = Array.from({ length: 36 }, (_, i) => ({
  d: `${0.55 + ((i * 7) % 11) / 16}s`,
  o: `-${((i * 5) % 13) / 10}s`,
}))

export function Waveform({ active, label }: { active: boolean; label: string }) {
  return (
    <div className="flex items-center gap-4">
      <div className={`flex h-12 flex-1 items-center gap-[3px] ${active ? 'wave-on' : ''}`} aria-hidden="true">
        {BARS.map((b, i) => (
          <span
            key={i}
            className="wave-bar h-full flex-1 rounded-full bg-text"
            style={{ '--d': b.d, '--o': b.o } as React.CSSProperties}
          />
        ))}
      </div>
      <span className="w-36 shrink-0 text-right text-sm text-muted">{label}</span>
    </div>
  )
}

export function Transcript({ lines, empty }: { lines: TranscriptLine[]; empty: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [lines.length])
  return (
    <div
      ref={box}
      role="log"
      aria-label="Call transcript"
      tabIndex={0}
      className="h-[340px] space-y-3 overflow-y-auto rounded-lg bg-ink p-4"
    >
      {lines.length === 0 && <p className="text-muted">{empty}</p>}
      {lines.map((l, i) => (
        <div key={i} className={l.who === 'operator' ? 'ml-8 text-right sm:ml-16' : 'mr-8 sm:mr-16'}>
          <div className="text-xs font-semibold text-muted">
            {l.who === 'vachan' ? 'VACHAN (AI)' : 'Operator'}
          </div>
          <p className={`mt-0.5 inline-block rounded-lg px-3 py-2 text-left ${l.who === 'vachan' ? 'bg-raised' : 'bg-line'}`}>
            {l.text}
            {l.gloss && <span className="mt-1 block text-sm text-muted">{l.gloss}</span>}
          </p>
        </div>
      ))}
    </div>
  )
}

export function AnswerRows({ record }: { record: Partial<SpokenAnswers> }) {
  return (
    <dl className="mt-2 divide-y divide-line">
      {RESOURCES.map((r) => {
        const answer = record[r]
        const detail = answer && answerDetail(answer)
        return (
          <div
            // Remount when the answer changes, so the highlight plays again.
            key={`${r}-${answer?.status}-${answer?.quote}`}
            className={`-mx-2 rounded px-2 py-2 ${answer ? 'heard' : ''}`}
          >
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold">{RESOURCE_LABEL[r]}</dt>
              <dd className={answer ? 'font-semibold' : 'text-muted'}>
                {answer ? (
                  <>
                    <span aria-hidden="true">{STATUS_GLYPH[answer.status]} </span>
                    {STATUS_LABEL[answer.status]}
                    {detail && <span className="font-normal text-muted"> ({detail})</span>}
                  </>
                ) : (
                  'Not heard yet'
                )}
              </dd>
            </div>
            {answer?.quote && <dd className="text-sm text-muted">“{answer.quote}”</dd>}
          </div>
        )
      })}
    </dl>
  )
}

export function RecordFields({ record, saved }: { record: Partial<SpokenAnswers>; saved: string | null }) {
  return (
    <section className="panel self-start" aria-labelledby="record-title">
      <h2 id="record-title" className="text-xl font-bold">What VACHAN writes down</h2>
      <p className="text-sm text-muted">Only what the operator says. Unsure means unknown, not no.</p>
      <AnswerRows record={record} />
      <p className="mt-3 min-h-12 border-t border-line pt-3" role="status">
        {saved ?? 'Saved to the map only after the operator confirms the read-back.'}
      </p>
    </section>
  )
}
