import { speakLine } from './speech'

/** A soft double ring, generated in the browser while the call connects. */
export function playRingTone(): () => void {
  try {
    const ctx = new AudioContext()
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(ctx.destination)
    for (const hz of [400, 425]) {
      const tone = ctx.createOscillator()
      tone.frequency.value = hz
      tone.connect(gain)
      tone.start()
    }
    for (let i = 0; i < 6; i++) {
      for (const offset of [0, 0.6]) {
        const at = ctx.currentTime + i * 3 + offset
        gain.gain.setTargetAtTime(0.05, at, 0.02)
        gain.gain.setTargetAtTime(0, at + 0.4, 0.02)
      }
    }
    return () => void ctx.close().catch(() => {})
  } catch {
    return () => {}
  }
}

export type RingSound = 'blocked' | 'on' | 'off'

const PICK_UP = {
  hi: 'इमरजेंसी कॉल है। कृपया फ़ोन उठाइए।',
  en: 'Emergency call. Please pick up the phone.',
}
const ROUND_MS = 4400
/** About 45 seconds, then the phone rings in silence. */
const MAX_ROUNDS = 10

/**
 * An incoming ring with a spoken "please pick up". Browsers allow no sound before the
 * first tap or key press, so it starts by itself at that moment.
 */
export function ringPhone(lang: 'hi' | 'en', isVisible: () => boolean, onSound: (s: RingSound) => void) {
  let ctx: AudioContext
  try {
    ctx = new AudioContext()
  } catch {
    onSound('off')
    return { toggle() {}, stop() {} }
  }
  let wanted = true
  let rounds = 0
  let stopVoice = () => {}
  let voiceTimer = 0
  const bus = ctx.createGain()
  bus.gain.value = 0
  bus.connect(ctx.destination)
  const tone = ctx.createOscillator()
  const trill = ctx.createOscillator()
  const depth = ctx.createGain()
  tone.type = 'triangle'
  tone.frequency.value = 1050
  trill.type = 'square'
  trill.frequency.value = 12
  depth.gain.value = 130
  trill.connect(depth).connect(tone.frequency)
  tone.connect(bus)
  tone.start()
  trill.start()

  const hush = () => {
    window.clearTimeout(voiceTimer)
    stopVoice()
    bus.gain.cancelScheduledValues(ctx.currentTime)
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
  }
  const ring = () => {
    if (!wanted || ctx.state !== 'running' || document.hidden || !isVisible() || rounds >= MAX_ROUNDS) return
    rounds++
    for (const offset of [0, 0.65]) {
      bus.gain.setTargetAtTime(0.09, ctx.currentTime + offset, 0.015)
      bus.gain.setTargetAtTime(0, ctx.currentTime + offset + 0.45, 0.03)
    }
    if (rounds % 2 === 1) {
      voiceTimer = window.setTimeout(() => {
        stopVoice = speakLine(PICK_UP[lang], lang, { voiceOn: true, onDone: () => {} })
      }, 1350)
    }
  }
  const report = () => onSound(!wanted ? 'off' : ctx.state === 'running' ? 'on' : 'blocked')
  const wake = (e?: Event) => {
    // The sound button decides for itself, or one tap would switch it on and off again.
    if (e?.target instanceof Element && e.target.closest('[data-ring-toggle]')) return
    if (wanted && ctx.state === 'suspended') void ctx.resume().catch(() => {})
  }
  ctx.onstatechange = () => {
    report()
    ring()
  }
  const gestures = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const
  gestures.forEach((g) => window.addEventListener(g, wake))
  const timer = window.setInterval(ring, ROUND_MS)
  report()
  // Some browsers allow sound at once for sites the visitor already uses.
  wake()
  ring()

  let stopped = false
  return {
    toggle() {
      const audible = wanted && ctx.state === 'running'
      wanted = !audible
      rounds = 0
      if (!wanted) hush()
      else if (ctx.state === 'running') ring()
      else void ctx.resume().catch(() => {})
      report()
    },
    stop() {
      if (stopped) return
      stopped = true
      window.clearInterval(timer)
      gestures.forEach((g) => window.removeEventListener(g, wake))
      hush()
      ctx.onstatechange = null
      void ctx.close().catch(() => {})
    },
  }
}
