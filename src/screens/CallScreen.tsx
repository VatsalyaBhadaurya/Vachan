import { useState } from 'react'
import { RecordFields } from '../components/CallParts'
import { Phone } from '../components/Phone'
import { ScreenTitle } from '../components/ScreenTitle'
import { useCall } from '../lib/useCall'
import { useStore } from '../state/store'
import { ScriptedCall } from './ScriptedCall'

export function CallScreen() {
  const [mode, setMode] = useState<'answer' | 'listen'>('answer')
  return (
    <>
      <ScreenTitle title={mode === 'answer' ? 'Your phone is ringing' : 'Listen to a call'}>
        {mode === 'answer'
          ? 'You are the operator. Answer once, then just talk: the microphone opens by itself after each question. “I think so” and “I am busy” are both fair answers.'
          : 'Three short calls written by hand, so you can hear how VACHAN handles an unsure operator, a correction and an on-call surgeon.'}
      </ScreenTitle>
      <div className="seg mb-6" role="group" aria-label="Call mode">
        <button type="button" aria-pressed={mode === 'answer'} onClick={() => setMode('answer')}>Answer it yourself</button>
        <button type="button" aria-pressed={mode === 'listen'} onClick={() => setMode('listen')}>Scripted replay</button>
      </div>
      {mode === 'answer' ? <AnswerCall /> : <ScriptedCall />}
    </>
  )
}

function AnswerCall() {
  const { state } = useStore()
  const [hospitalId, setHospitalId] = useState('ujaliban')
  const call = useCall(hospitalId)
  const busy = call.phase === 'connecting' || call.phase === 'active'
  const hospital = state.hospitals.find((h) => h.id === hospitalId)!
  const saved = state.hospitals.find((h) => h.id === call.savedTo)

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[340px_minmax(0,1fr)]">
      <Phone call={call} hospitalName={hospital.name} />
      <div className="max-w-[620px]">
        <label className="mb-4 block">
          <span className="block font-semibold">Your hospital</span>
          <select
            className="mt-1 min-h-11 w-full rounded-lg border border-line bg-panel px-3"
            value={hospitalId}
            disabled={busy}
            onChange={(e) => setHospitalId(e.target.value)}
          >
            {state.hospitals.map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
        </label>
        <RecordFields
          record={call.record}
          saved={
            saved
              ? `Read-back confirmed. Saved to ${saved.short} on the map.`
              : call.phase === 'ended'
                ? 'The read-back was not confirmed, so nothing was saved.'
                : null
          }
        />
        {saved && <a className="btn mt-3" href="#/map">See {saved.short} on the map</a>}
        <p className="mt-4 text-sm text-muted">
          Do not say real patient or hospital details. In a Live AI call your words go to an AI service, which may store and review them. Your browser may also send audio to its own speech service.
        </p>
      </div>
    </div>
  )
}
