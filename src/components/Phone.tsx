import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MAX_OPERATOR_CHARS } from '../../shared/limits'
import { RESOURCES } from '../engine/config'
import type { Call } from '../lib/useCall'
import { arc } from './DistrictMap'
import { Icon } from './Icons'

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

function status(call: Call): string {
  const { phase, activity, live, savedTo } = call
  if (phase === 'incoming') return 'Incoming call'
  if (phase === 'connecting') return 'Connecting'
  if (phase === 'declined') return 'Call declined'
  if (phase === 'ended') return savedTo ? 'Call ended. Record saved.' : 'Call ended. Nothing saved.'
  if (!live) return 'Playing a scripted call'
  if (activity === 'speaking') return 'VACHAN is speaking'
  if (activity === 'listening') return 'Listening. Just talk.'
  if (activity === 'thinking') return 'One moment'
  return call.muted ? 'Your microphone is off' : 'Your turn'
}

export function Phone({ call, hospitalName }: { call: Call; hospitalName: string }) {
  const { phase, activity, live, lines, record, interim, notice } = call
  const [draft, setDraft] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const inCall = phase === 'connecting' || phase === 'active'
  const resting = phase === 'incoming' || phase === 'declined'

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [lines.length, interim, notice])
  useEffect(() => {
    if (call.typing) input.current?.focus()
  }, [call.typing])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (activity === 'thinking' || !draft.trim()) return
    call.say(draft)
    setDraft('')
  }

  return (
    <section className="phone night" aria-label="Simulated phone call">
      <div className={`flex flex-col items-center px-5 text-center ${resting ? 'pt-12' : 'pt-7'}`}>
        <Emblem known={RESOURCES.map((r) => Boolean(record[r]))} pulsing={phase === 'incoming' || activity === 'speaking'} small={!resting} />
        <h2 className={`font-bold ${resting ? 'mt-5 text-3xl' : 'mt-2 text-xl'}`}>VACHAN</h2>
        <p className="text-sm text-muted">
          AI assistant, {live === false ? 'Scripted replay' : 'Live AI'}
        </p>
        <p className="mt-1 font-semibold" role="status">
          {status(call)}
          {phase === 'active' && <span className="font-normal text-muted" aria-hidden="true"> {clock(call.seconds)}</span>}
        </p>
      </div>

      <div ref={log} role="log" aria-label="Call captions" tabIndex={0} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-5 py-3">
        {phase === 'incoming' && (
          <p className="px-2 pt-2 text-center text-muted">For the duty desk at {hospitalName}. That is you.</p>
        )}
        {phase === 'declined' && (
          <p className="px-2 pt-2 text-center text-muted">
            No problem. A busy operator can always refuse, and VACHAN hangs up at once.
          </p>
        )}
        {lines.map((l, i) => (
          <p key={i} className={l.who === 'operator' ? 'ml-8 text-right text-muted' : 'mr-4'}>
            <span className="sr-only">{l.who === 'operator' ? 'Operator: ' : 'VACHAN: '}</span>
            {l.text}
            {l.gloss && <span className="block text-sm text-muted">{l.gloss}</span>}
          </p>
        ))}
        {interim && <p className="ml-8 text-right">{interim}</p>}
        {activity === 'thinking' && phase === 'active' && (
          <p className="dots" aria-hidden="true"><i /><i /><i /></p>
        )}
        {notice && (
          <div role="alert" className="rounded-xl bg-raised p-3 text-sm">
            {notice}
            {call.canRetry && (
              <button type="button" className="btn btn-primary mt-2 flex" onClick={call.retry}>Try again</button>
            )}
          </div>
        )}
      </div>

      {inCall && call.typing && (
        <form onSubmit={submit} className="flex gap-2 px-4 pb-3">
          <input
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_OPERATOR_CHARS}
            aria-label="Type your answer as the operator"
            placeholder="Type your answer"
            className="min-h-11 min-w-0 flex-1 rounded-full bg-raised px-4 placeholder:text-muted"
          />
          <button type="submit" className="btn btn-primary rounded-full" disabled={activity === 'thinking' || !draft.trim()}>Send</button>
        </form>
      )}

      {inCall ? (
        <div className="flex items-center justify-between px-6 pb-8 pt-2">
          {live ? (
            <>
              <Round label={call.muted ? 'Turn microphone on' : 'Turn microphone off'} pressed={call.muted} onClick={call.toggleMute}>
                <Icon name="mic" off={call.muted} />
              </Round>
              <Round label={call.typing ? 'Close keyboard' : 'Type instead'} pressed={call.typing} onClick={call.toggleKeyboard}>
                <Icon name="keyboard" />
              </Round>
            </>
          ) : (
            <span />
          )}
          <Round label={call.speaker ? 'Turn voice off' : 'Turn voice on'} pressed={!call.speaker} onClick={call.toggleSpeaker}>
            <Icon name="speaker" off={!call.speaker} />
          </Round>
          <Round label="Hang up" kind="end" onClick={call.hangUp}>
            <Icon name="phone" className="size-7 rotate-[135deg]" />
          </Round>
        </div>
      ) : (
        <div className="px-8 pb-9">
          <div className="mb-6 flex justify-center">
            <div className="seg" role="group" aria-label="Language you will speak">
              <button type="button" lang="hi" aria-pressed={call.lang === 'hi'} onClick={() => call.setLang('hi')}>हिन्दी</button>
              <button type="button" aria-pressed={call.lang === 'en'} onClick={() => call.setLang('en')}>English</button>
            </div>
          </div>
          <div className={`flex items-center ${phase === 'incoming' ? 'justify-between' : 'justify-center'}`}>
            {phase === 'incoming' && (
              <Round label="Decline the call" kind="end" big onClick={call.decline}>
                <Icon name="phone" className="size-8 rotate-[135deg]" />
              </Round>
            )}
            <Round
              label={phase === 'incoming' ? 'Answer the call' : 'Call again'}
              kind="answer"
              big
              disabled={live === null}
              onClick={call.answer}
            >
              <Icon name="phone" className={`size-8 ${phase === 'incoming' ? 'wiggle' : ''}`} />
            </Round>
          </div>
        </div>
      )}
    </section>
  )
}

function Round({ label, kind, pressed, big, disabled, onClick, children }: {
  label: string
  kind?: 'answer' | 'end'
  pressed?: boolean
  big?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  const look = kind === 'answer' ? 'round-answer' : kind === 'end' ? 'round-end' : pressed ? 'bg-text text-ink' : 'bg-raised'
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={kind ? undefined : pressed}
      disabled={disabled}
      onClick={onClick}
      className={`round grid place-items-center rounded-full ${big ? 'size-[72px]' : 'size-14'} ${look}`}
    >
      {children}
    </button>
  )
}

/** The map's six-part ring. Each part lights up when that answer is heard. */
function Emblem({ known, pulsing, small }: { known: boolean[]; pulsing: boolean; small: boolean }) {
  return (
    <svg viewBox="-60 -60 120 120" className={`overflow-visible ${small ? 'size-20' : 'size-36'}`} aria-hidden="true">
      {pulsing && <circle className="ring-out" r="36" fill="none" stroke="var(--color-fresh)" strokeWidth="2" />}
      {known.map((k, i) => (
        <path
          key={i}
          d={arc(i * 60 + 4, i * 60 + 56, 42)}
          fill="none"
          stroke={k ? 'var(--color-fresh)' : 'var(--color-stale)'}
          strokeWidth={k ? 11 : 4}
          style={{ transition: 'stroke .5s, stroke-width .5s' }}
        />
      ))}
      <text textAnchor="middle" y="9" fontSize="24" fontWeight="700" fill="var(--color-text)">वचन</text>
    </svg>
  )
}
