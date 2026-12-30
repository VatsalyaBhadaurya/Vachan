import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MAX_OPERATOR_CHARS, MAX_OPERATOR_TURNS } from '../../shared/limits'
import type { AgentReply, CallRecord, Turn } from '../../shared/schema'
import { RecordFields, Transcript, Waveform } from '../components/CallParts'
import type { SpokenAnswers } from '../data/hospitals'
import { canListen, createRecognition, speakLine, type Recognition } from '../lib/speech'
import { useStore } from '../state/store'

const toAnswers = (r: CallRecord): SpokenAnswers => ({
  icu_bed: r.icu_bed,
  ventilator: r.ventilator,
  blood: r.blood,
  anaesthetist: { status: r.anaesthetist.status, quote: r.anaesthetist.quote, arrivalMinutes: r.anaesthetist.arrival_minutes },
  surgeon: { status: r.surgeon.status, quote: r.surgeon.quote, arrivalMinutes: r.surgeon.arrival_minutes },
  oxygen: r.oxygen,
})

/** Hide fields nobody has spoken about yet. */
const heardOnly = (r: CallRecord, final: boolean): Partial<SpokenAnswers> =>
  Object.fromEntries(
    Object.entries(toAnswers(r)).filter(([, a]) => final || a.status !== 'unknown' || a.quote),
  )

export function LiveCall({ voiceOn }: { voiceOn: boolean }) {
  const { state, dispatch } = useStore()
  const [available, setAvailable] = useState<boolean | null>(null)
  const [hospitalId, setHospitalId] = useState('ujaliban')
  const [turns, setTurns] = useState<Turn[]>([])
  const [phase, setPhase] = useState<'idle' | 'active' | 'ended'>('idle')
  const [waiting, setWaiting] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [saved, setSaved] = useState(false)
  const [listening, setListening] = useState(false)
  const [micLang, setMicLang] = useState<'hi-IN' | 'en-IN'>('hi-IN')
  const recognition = useRef<Recognition | null>(null)
  const request = useRef<AbortController | null>(null)
  const stopSpeech = useRef<() => void>(() => {})
  const input = useRef<HTMLInputElement>(null)

  const hospital = state.hospitals.find((h) => h.id === hospitalId)!
  const lastReply = [...turns].reverse().find((t) => t.role === 'agent')?.reply
  const operatorTurns = turns.filter((t) => t.role === 'operator').length
  const atLimit = operatorTurns >= MAX_OPERATOR_TURNS
  const unanswered = turns.at(-1)?.role === 'operator'

  useEffect(() => {
    const check = new AbortController()
    fetch('/api/call', { signal: check.signal })
      .then((r) => r.json())
      .then((b: { live?: boolean }) => setAvailable(b.live === true))
      .catch(() => {
        if (!check.signal.aborted) setAvailable(false)
      })
    return () => {
      check.abort()
      request.current?.abort()
      recognition.current?.abort()
      stopSpeech.current()
    }
  }, [])

  useEffect(() => {
    if (!voiceOn) {
      stopSpeech.current()
      setSpeaking(false)
    }
  }, [voiceOn])

  const send = async (next: Turn[]) => {
    const controller = new AbortController()
    request.current = controller
    stopSpeech.current()
    setSpeaking(false)
    setTurns(next)
    setError(null)
    setWaiting(true)
    try {
      const res = await fetch('/api/call', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ turns: next }),
        signal: controller.signal,
      })
      const body = (await res.json().catch(() => null)) as
        | { reply?: AgentReply; error?: { message: string } }
        | null
      if (!res.ok || !body?.reply) {
        setError(body?.error?.message ?? 'Live AI could not be reached. Send your line again.')
        return
      }
      const reply = body.reply
      setTurns([...next, { role: 'agent', reply }])
      if (reply.read_back_confirmed) {
        dispatch({ type: 'saveRecord', id: hospitalId, record: toAnswers(reply.record) })
        setSaved(true)
      }
      if (reply.call_ended) setPhase('ended')
      else window.setTimeout(() => input.current?.focus(), 0)
      setSpeaking(true)
      stopSpeech.current = speakLine(reply.say, reply.language, { voiceOn, onDone: () => setSpeaking(false) })
    } catch {
      if (!controller.signal.aborted) setError('Live AI could not be reached. Check your connection, then try again.')
    } finally {
      if (request.current === controller) setWaiting(false)
    }
  }

  const start = () => {
    setPhase('active')
    setSaved(false)
    void send([])
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || waiting || atLimit || turns.at(-1)?.role !== 'agent') return
    setDraft('')
    void send([...turns, { role: 'operator', text }])
  }
  const hangUp = () => {
    request.current?.abort()
    recognition.current?.abort()
    stopSpeech.current()
    setWaiting(false)
    setSpeaking(false)
    setError(null)
    setPhase('ended')
  }
  const listen = () => {
    if (listening) return recognition.current?.abort()
    const r = createRecognition()
    if (!r) return
    stopSpeech.current()
    setSpeaking(false)
    r.lang = micLang
    r.interimResults = false
    r.onresult = (e) => setDraft(e.results[0][0].transcript.slice(0, MAX_OPERATOR_CHARS))
    r.onerror = (e) => {
      if (e.error !== 'aborted') setError('The microphone did not work. Type your answer instead.')
    }
    r.onend = () => {
      setListening(false)
      input.current?.focus()
    }
    recognition.current = r
    setListening(true)
    r.start()
  }

  if (available === null) return <p className="panel">Checking whether Live AI is available…</p>
  if (!available) {
    return (
      <div className="panel max-w-[68ch]">
        <h2 className="text-xl font-bold">Live AI is not set up on this site</h2>
        <p className="mt-2 text-muted">
          It needs a language model key on the server. Everything else works without one: choose Scripted replay above to see three full calls.
        </p>
      </div>
    )
  }

  const lines = turns.map((t) =>
    t.role === 'agent'
      ? { who: 'vachan' as const, text: t.reply.say }
      : { who: 'operator' as const, text: t.text },
  )

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
      <section className="panel min-w-0" aria-label="Live AI call">
        <div className="flex flex-wrap items-end gap-3">
          <label>
            <span className="block text-sm text-muted">You are the operator at</span>
            <select
              className="mt-1 min-h-11 max-w-full rounded-lg bg-raised px-3 font-semibold"
              value={hospitalId}
              disabled={phase === 'active'}
              onChange={(e) => {
                setHospitalId(e.target.value)
                setTurns([])
                setSaved(false)
                setPhase('idle')
              }}
            >
              {state.hospitals.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </label>
          <span className="mb-2 rounded border border-muted px-2 py-0.5 text-sm font-semibold">Live AI</span>
        </div>
        <p className="my-2 text-muted">
          Answer in Hindi, English or both. Try “I think so” for one answer. Do not enter real patient or hospital details: your words are sent to an AI service, which may store and review them.
        </p>
        <Waveform
          active={speaking || listening}
          label={waiting ? 'VACHAN is thinking' : listening ? 'Listening to you' : speaking ? 'VACHAN speaking' : phase === 'ended' ? 'Call ended' : phase === 'active' ? 'Your turn' : 'Ready'}
        />
        <div className="mt-2">
          <Transcript lines={lines} empty={waiting ? 'Connecting the call…' : 'Start the call and VACHAN will speak first.'} />
        </div>

        {error && (
          <div role="alert" className="mt-3 rounded-lg border border-text p-3">
            <p>{error}</p>
            {phase === 'active' && (unanswered || turns.length === 0) && (
              <button type="button" className="btn mt-2" onClick={() => void send(turns)}>Send again</button>
            )}
          </div>
        )}

        {phase === 'active' ? (
          <>
            <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
              <input
                ref={input}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={MAX_OPERATOR_CHARS}
                disabled={atLimit}
                aria-label="Your answer as the operator"
                placeholder="Your answer as the operator"
                className="min-h-11 min-w-0 flex-[1_1_220px] rounded-lg border border-line bg-ink px-3 placeholder:text-muted"
              />
              <button type="submit" className="btn btn-primary" disabled={waiting || atLimit || !draft.trim() || unanswered}>
                Answer
              </button>
              <button type="button" className="btn" onClick={hangUp}>Hang up</button>
            </form>
            {canListen && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" className="btn" aria-pressed={listening} disabled={waiting || atLimit} onClick={listen}>
                  {listening ? 'Stop listening' : 'Speak instead'}
                </button>
                <div className="seg" role="group" aria-label="Language you will speak">
                  <button type="button" aria-pressed={micLang === 'hi-IN'} onClick={() => setMicLang('hi-IN')}>Hindi</button>
                  <button type="button" aria-pressed={micLang === 'en-IN'} onClick={() => setMicLang('en-IN')}>English</button>
                </div>
                <span className="text-sm text-muted">Your browser may send audio to its own speech service.</span>
              </div>
            )}
            <p className="mt-2 text-sm text-muted">
              {atLimit
                ? 'This call reached its limit. Hang up, then start a new one.'
                : `${operatorTurns} of ${MAX_OPERATOR_TURNS} turns used.`}
            </p>
          </>
        ) : (
          <button type="button" className="btn btn-primary mt-3" onClick={start}>
            {phase === 'ended' ? 'Start a new call' : 'Start call'}
          </button>
        )}
      </section>
      <RecordFields
        record={lastReply ? heardOnly(lastReply.record, saved) : {}}
        saved={
          saved
            ? `Read-back confirmed. Saved to ${hospital.short} on the map.`
            : phase === 'ended'
              ? 'The read-back was not confirmed, so nothing was saved.'
              : null
        }
      />
    </div>
  )
}
