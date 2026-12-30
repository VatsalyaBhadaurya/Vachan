import { useCallback, useEffect, useRef, useState } from 'react'
import { initialState, type State } from '../state/reducer'
import { useStore } from '../state/store'
import { go } from './useRoute'

const FADE_MINUTES = 180
const FADE_MS = 7500

interface Step {
  ms: number
  caption: string
}

/** About one minute in total. */
export const DEMO_STEPS: Step[] = [
  { ms: 6000, caption: 'Eight fictional hospitals. A bright ring means VACHAN heard from them recently.' },
  { ms: 9000, caption: 'Three hours pass and nobody calls. Every answer loses trust, and the rings fade.' },
  { ms: 10000, caption: 'Scripted call to Meghdhara. “Is blood available now?” “Yes, O positive and B positive.” Its ring is fresh again.' },
  { ms: 5000, caption: 'Ten minutes later, an emergency: bleeding after childbirth.' },
  { ms: 9000, caption: 'VACHAN ranks every hospital by expected time to treatment, then rings the top three again.' },
  { ms: 8000, caption: 'Tarapath is nearest, but cannot confirm blood. Meghdhara is further, and just did.' },
  { ms: 8000, caption: 'A person decides. Press “Confirm with hospital”, or the demo will press it for you.' },
  { ms: 6000, caption: 'Only now does the route appear. That is VACHAN: ask, let trust fade, ask again, and let a person confirm.' },
]
const CONFIRM_STEP = 6

/** Timers started before the demo have expired by the time it is restored. */
const settle = (s: State): State => ({
  ...s,
  ringing: [],
  emergency: s.emergency?.phase === 'calling' ? { ...s.emergency, phase: 'ranked' } : s.emergency,
})

export function useDemo() {
  const { state, dispatch, placeCall } = useStore()
  const [step, setStep] = useState<number | null>(null)
  const [run, setRun] = useState(0)
  const before = useRef<State | null>(null)
  const latest = useRef(state)
  latest.current = state

  useEffect(() => {
    if (step === null) return
    let ticker: number | undefined
    if (step === 0) {
      dispatch({ type: 'restore', state: { ...initialState(), speed: 1 } })
      go('map')
    } else if (step === 1) {
      const started = performance.now()
      let done = 0
      ticker = window.setInterval(() => {
        const progress = Math.min(1, (performance.now() - started) / FADE_MS)
        dispatch({ type: 'tick', minutes: (progress - done) * FADE_MINUTES })
        done = progress
        if (progress === 1) window.clearInterval(ticker)
      }, 100)
    } else if (step === 2) {
      placeCall('meghdhara')
    } else if (step === 3) {
      dispatch({ type: 'tick', minutes: 10 })
      dispatch({ type: 'emergencyOpen', emergency: 'childbirth' })
      go('emergency')
    } else if (step === 4) {
      dispatch({ type: 'emergencyRank' })
    }
    const timer = window.setTimeout(() => {
      if (step === CONFIRM_STEP && latest.current.emergency?.phase === 'reranked') {
        dispatch({ type: 'emergencyConfirm', hospitalId: 'meghdhara', byDemo: true })
      }
      setStep(step + 1 < DEMO_STEPS.length ? step + 1 : null)
    }, DEMO_STEPS[step].ms)
    return () => {
      window.clearTimeout(timer)
      window.clearInterval(ticker)
    }
  }, [step, dispatch, placeCall])

  // A visitor may confirm before the timer does.
  const confirmed = state.emergency?.phase === 'confirmed'
  useEffect(() => {
    if (confirmed) setStep((s) => (s !== null && s <= CONFIRM_STEP ? CONFIRM_STEP + 1 : s))
  }, [confirmed])

  const start = useCallback(() => {
    before.current = settle(latest.current)
    setRun((r) => r + 1)
    setStep(0)
  }, [])

  const skip = useCallback(() => {
    if (before.current) dispatch({ type: 'restore', state: before.current })
    setStep(null)
  }, [dispatch])

  return { step, run, start, skip }
}
