import { useCallback, useEffect, useRef, useState } from 'react'
import { MAX_OPERATOR_CHARS, MAX_OPERATOR_TURNS } from '../../shared/limits'
import type { AgentReply, CallRecord, Turn } from '../../shared/schema'
import type { TranscriptLine } from '../components/CallParts'
import type { SpokenAnswers } from '../data/hospitals'
import { heardSoFar, SCRIPTS } from '../data/scripts'
import { useStore } from '../state/store'
import { markStep } from './journey'
import { playRingTone } from './ringTone'
import { canListen, createRecognition, speakLine, unlockSpeech, type Recognition } from './speech'

export type CallPhase = 'incoming' | 'connecting' | 'active' | 'ended' | 'declined'
export type Activity = 'idle' | 'speaking' | 'listening' | 'thinking'
export type CallLang = 'hi' | 'en'

let liveCheck: Promise<boolean> | null = null
const checkLive = () =>
  (liveCheck ??= fetch('/api/call')
    .then((r) => r.json())
    .then((b: { live?: boolean }) => b.live === true)
    .catch(() => false))

const toAnswers = (r: CallRecord): SpokenAnswers => {
  const person = (p: CallRecord['surgeon']) => ({
    status: p.status,
    quote: p.quote,
    arrivalMinutes: p.arrival_minutes,
  })
  return { ...r, anaesthetist: person(r.anaesthetist), surgeon: person(r.surgeon) }
}

/** Leaves out resources nobody has spoken about yet. */
const heardOnly = (r: CallRecord): Partial<SpokenAnswers> =>
  Object.fromEntries(
    Object.entries(toAnswers(r)).filter(([, a]) => a.status !== 'unknown' || a.quote),
  )

/** Pauses with no speech before the phone stops listening by itself. */
const MAX_SILENCES = 3

/**
 * One phone call in which the visitor is the hospital operator.
 * After one tap it runs hands-free: VACHAN speaks, the microphone opens, the visitor
 * answers, and so on. Without a model key it plays a scripted call instead.
 */
export function useCall(hospitalId: string) {
  const { dispatch } = useStore()
  const [live, setLive] = useState<boolean | null>(null)
  const [lang, setLang] = useState<CallLang>('hi')
  const [phase, setPhase] = useState<CallPhase>('incoming')
  const [activity, setActivity] = useState<Activity>('idle')
  const [lines, setLines] = useState<TranscriptLine[]>([])
  const [record, setRecord] = useState<Partial<SpokenAnswers>>({})
  const [savedTo, setSavedTo] = useState<string | null>(null)
  const [interim, setInterim] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [canRetry, setCanRetry] = useState(false)
  const [muted, setMuted] = useState(false)
  const [speaker, setSpeaker] = useState(true)
  const [typing, setTyping] = useState(false)
  const [seconds, setSeconds] = useState(0)

  // Timers and browser speech callbacks outlive a render, so they read from here.
  const call = useRef({
    id: 0,
    turns: [] as Turn[],
    muted: false,
    speaker: true,
    typing: false,
    silences: 0,
    stopVoice: () => {},
    stopRing: () => {},
    ear: null as Recognition | null,
    request: null as AbortController | null,
  }).current

  useEffect(() => {
    let current = true
    void checkLive().then((ok) => current && setLive(ok))
    return () => {
      current = false
    }
  }, [])

  const stopListening = useCallback(() => {
    if (!call.ear) return
    call.ear.onend = call.ear.onresult = call.ear.onerror = null
    call.ear.abort()
    call.ear = null
    setInterim('')
  }, [call])

  const stopAll = useCallback(() => {
    call.id++
    call.request?.abort()
    call.stopVoice()
    call.stopRing()
    stopListening()
    setActivity('idle')
  }, [call, stopListening])

  useEffect(() => stopAll, [stopAll])

  useEffect(() => {
    if (phase !== 'active') return
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(timer)
  }, [phase])

  const openKeyboard = (message: string | null) => {
    call.typing = true
    setTyping(true)
    setActivity('idle')
    setNotice(message)
  }

  const listen = () => {
    const { id } = call
    stopListening()
    if (call.muted || call.typing) return setActivity('idle')
    const ear = canListen ? createRecognition() : null
    if (!ear) return openKeyboard('This browser cannot listen. Type your answer instead.')
    let heard = ''
    let blocked = false
    ear.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
    ear.interimResults = true
    ear.onresult = (e) => {
      const results = Array.from(e.results)
      const text = results.map((r) => r[0].transcript).join(' ').trim()
      setInterim(text)
      heard = text
    }
    ear.onerror = (e) => {
      blocked = !['no-speech', 'aborted'].includes(e.error)
    }
    ear.onend = () => {
      if (id !== call.id) return
      call.ear = null
      setInterim('')
      if (heard) {
        call.silences = 0
        return void say(heard)
      }
      if (blocked) return openKeyboard('The microphone is not available. Type your answer instead.')
      if (++call.silences < MAX_SILENCES) return listen()
      call.silences = 0
      call.muted = true
      setMuted(true)
      setActivity('idle')
      setNotice('Nothing heard. Tap the microphone to talk, or use the keyboard.')
    }
    call.ear = ear
    setNotice(null)
    setActivity('listening')
    try {
      ear.start()
    } catch {
      call.ear = null
      openKeyboard('The microphone is not available. Type your answer instead.')
    }
  }

  const finish = () => {
    stopAll()
    markStep('call')
    setPhase('ended')
  }

  const request = async () => {
    const { id } = call
    setNotice(null)
    setCanRetry(false)
    setActivity('thinking')
    const controller = new AbortController()
    call.request = controller
    let problem = 'The line dropped. Check your connection.'
    let reply: AgentReply | undefined
    try {
      const res = await fetch('/api/call', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ turns: call.turns, language: lang }),
        signal: controller.signal,
      })
      const body = (await res.json()) as { reply?: AgentReply; error?: { message: string } }
      reply = body.reply
      problem = body.error?.message ?? problem
    } catch {
      // Handled below: no reply means the turn failed.
    }
    if (id !== call.id) return
    call.stopRing()
    if (!reply) {
      setPhase('active')
      setActivity('idle')
      setNotice(problem)
      setCanRetry(true)
      return
    }
    const { say: text, language, record: facts, read_back_confirmed, call_ended } = reply
    call.turns = [...call.turns, { role: 'agent', reply }]
    setPhase('active')
    setLines((l) => [...l, { who: 'vachan', text }])
    setRecord(read_back_confirmed ? toAnswers(facts) : heardOnly(facts))
    if (read_back_confirmed) {
      dispatch({ type: 'saveRecord', id: hospitalId, record: toAnswers(facts) })
      setSavedTo(hospitalId)
    }
    setActivity('speaking')
    const spent = call.turns.filter((t) => t.role === 'operator').length >= MAX_OPERATOR_TURNS
    call.stopVoice = speakLine(text, language, {
      voiceOn: call.speaker,
      onDone: () => {
        if (id !== call.id) return
        if (call_ended || spent) finish()
        else listen()
      },
    })
  }

  /** The visitor's answer, spoken or typed. */
  const say = (raw: string) => {
    const text = raw.trim().slice(0, MAX_OPERATOR_CHARS)
    if (!text || call.turns.at(-1)?.role !== 'agent') return
    call.stopVoice()
    stopListening()
    call.turns = [...call.turns, { role: 'operator', text }]
    setLines((l) => [...l, { who: 'operator', text }])
    void request()
  }

  const playScript = () => {
    const { id } = call
    const script = SCRIPTS.find((s) => s.id === (lang === 'hi' ? 'hinglish' : 'english'))!
    const step = (i: number) => {
      if (id !== call.id) return
      const line = script.lines[i]
      if (!line) {
        const full = heardSoFar(script.lines, script.lines.length) as SpokenAnswers
        dispatch({ type: 'saveRecord', id: script.hospitalId, record: full })
        setSavedTo(script.hospitalId)
        return finish()
      }
      setLines(script.lines.slice(0, i + 1))
      setRecord(heardSoFar(script.lines, i + 1))
      setActivity('speaking')
      call.stopVoice = speakLine(line.text, script.lang, {
        voiceOn: call.speaker,
        operator: line.who === 'operator',
        onDone: () => step(i + 1),
      })
    }
    setPhase('active')
    step(0)
  }

  const answer = () => {
    stopAll()
    call.turns = []
    call.silences = 0
    call.muted = false
    call.typing = false
    setMuted(false)
    setTyping(false)
    setLines([])
    setRecord({})
    setSavedTo(null)
    setNotice(null)
    setCanRetry(false)
    setSeconds(0)
    setPhase('connecting')
    unlockSpeech()
    if (call.speaker) call.stopRing = playRingTone()
    if (live) return void request()
    const { id } = call
    window.setTimeout(() => {
      if (id !== call.id) return
      call.stopRing()
      playScript()
    }, 1400)
  }

  const decline = () => {
    stopAll()
    setPhase('declined')
  }

  const toggleMute = () => {
    call.muted = !call.muted
    setMuted(call.muted)
    setNotice(null)
    if (call.muted) {
      stopListening()
      if (activity === 'listening') setActivity('idle')
    } else {
      call.typing = false
      setTyping(false)
      if (activity === 'idle' && call.turns.at(-1)?.role === 'agent') listen()
    }
  }

  const toggleKeyboard = () => {
    if (!call.typing) {
      stopListening()
      if (activity === 'listening') setActivity('idle')
      call.typing = true
      setTyping(true)
      return
    }
    call.typing = false
    setTyping(false)
    setNotice(null)
    if (activity === 'idle' && call.turns.at(-1)?.role === 'agent') listen()
  }

  const toggleSpeaker = () => {
    call.speaker = !call.speaker
    setSpeaker(call.speaker)
  }

  return {
    live, lang, setLang, phase, activity, lines, record, savedTo, interim, notice, canRetry,
    muted, speaker, typing, seconds,
    answer, decline, hangUp: finish, say, retry: () => void request(),
    toggleMute, toggleKeyboard, toggleSpeaker,
  }
}

export type Call = ReturnType<typeof useCall>
