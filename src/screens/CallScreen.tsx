import { useState } from 'react'
import { ScreenTitle } from '../components/ScreenTitle'
import { LiveCall } from './LiveCall'
import { ScriptedCall } from './ScriptedCall'

export function CallScreen() {
  const [mode, setMode] = useState<'scripted' | 'live'>('scripted')
  const [voiceOn, setVoiceOn] = useState(true)
  return (
    <>
      <ScreenTitle title="One short call, one honest record">
        VACHAN says it is an AI, asks one question at a time, and reads the answers back. Watch the record fill in as facts are heard.
      </ScreenTitle>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="seg" role="group" aria-label="Call mode">
          <button type="button" aria-pressed={mode === 'scripted'} onClick={() => setMode('scripted')}>Scripted replay</button>
          <button type="button" aria-pressed={mode === 'live'} onClick={() => setMode('live')}>Live AI</button>
        </div>
        <button type="button" className="btn" aria-pressed={voiceOn} onClick={() => setVoiceOn(!voiceOn)}>
          {voiceOn ? 'Voice on' : 'Voice off'}
        </button>
      </div>
      {mode === 'scripted' ? <ScriptedCall voiceOn={voiceOn} /> : <LiveCall voiceOn={voiceOn} />}
    </>
  )
}
