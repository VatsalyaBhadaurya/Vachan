import { useEffect, useState } from 'react'
import { RecordFields, Transcript, Waveform } from '../components/CallParts'
import { Icon } from '../components/Icons'
import type { SpokenAnswers } from '../data/hospitals'
import { heardSoFar, SCRIPTS } from '../data/scripts'
import { speakLine, useHasVoice } from '../lib/speech'
import { useStore } from '../state/store'

export function ScriptedCall() {
  const [voiceOn, setVoiceOn] = useState(true)
  const { state, dispatch } = useStore()
  const [scriptId, setScriptId] = useState('hinglish')
  const [shown, setShown] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [done, setDone] = useState(false)
  const script = SCRIPTS.find((s) => s.id === scriptId)!
  const hospital = state.hospitals.find((h) => h.id === script.hospitalId)!
  const hasVoice = useHasVoice(script.lang)
  const line = script.lines[shown - 1]

  useEffect(() => {
    if (!playing || !line) return
    return speakLine(line.text, script.lang, {
      voiceOn,
      operator: line.who === 'operator',
      onDone: () => {
        if (shown < script.lines.length) setShown(shown + 1)
        else finish()
      },
    })
    // Muting part-way through restarts the current line only.
  }, [playing, shown, script, voiceOn])

  const finish = () => {
    setPlaying(false)
    setDone(true)
    setShown(script.lines.length)
    dispatch({
      type: 'saveRecord',
      id: script.hospitalId,
      record: heardSoFar(script.lines, script.lines.length) as SpokenAnswers,
    })
  }
  const start = () => {
    setDone(false)
    setShown(1)
    setPlaying(true)
  }
  const choose = (id: string) => {
    setScriptId(id)
    setPlaying(false)
    setDone(false)
    setShown(0)
  }
  const paused = !playing && shown > 0 && !done

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
      <section className="panel min-w-0" aria-label="Scripted call">
        <div className="flex flex-wrap items-center gap-3">
          <div className="seg" role="group" aria-label="Call language">
            {SCRIPTS.map((s) => (
              <button key={s.id} type="button" aria-pressed={s.id === scriptId} onClick={() => choose(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <span className="rounded border border-muted px-2 py-0.5 text-sm font-semibold">Scripted replay</span>
        </div>
        <h2 className="mt-3 text-xl font-bold">{hospital.name}</h2>
        <p className="mb-2 text-muted">{script.summary}</p>
        <Waveform
          active={playing}
          label={
            playing
              ? line?.who === 'vachan'
                ? 'VACHAN speaking'
                : 'Operator speaking'
              : done
                ? 'Call ended'
                : paused
                  ? 'Paused'
                  : 'Ready'
          }
        />
        <div className="mt-2">
          <Transcript lines={script.lines.slice(0, shown)} empty="Play the call to see it line by line." />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="round grid size-14 place-items-center rounded-full bg-text text-ink"
            aria-label={playing ? 'Pause call' : paused ? 'Resume call' : done ? 'Play call again' : 'Play call'}
            onClick={playing ? () => setPlaying(false) : paused ? () => setPlaying(true) : start}
          >
            <Icon name={playing ? 'pause' : 'play'} className="size-7" />
          </button>
          <button
            type="button"
            className="round grid size-14 place-items-center rounded-full bg-raised"
            aria-label={voiceOn ? 'Turn voice off' : 'Turn voice on'}
            onClick={() => setVoiceOn(!voiceOn)}
          >
            <Icon name="speaker" off={!voiceOn} />
          </button>
          {shown > 0 && !done && (
            <button type="button" className="btn" onClick={finish}>Skip to the end</button>
          )}
        </div>
        {voiceOn && !hasVoice && (
          <p className="mt-3 text-sm text-muted">
            This device has no {script.lang === 'en' ? 'English' : 'Hindi'} voice, so this call plays as text only.
          </p>
        )}
      </section>
      <RecordFields
        record={heardSoFar(script.lines, shown)}
        saved={done ? `Read-back confirmed. Saved to ${hospital.short} on the map.` : null}
      />
    </div>
  )
}
