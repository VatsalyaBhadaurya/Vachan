import { useEffect, useState } from 'react'
import type { Lang } from '../data/scripts'

/** Safari only lets a page speak later if it speaks once inside a tap. */
export function unlockSpeech() {
  if (!synth) return
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  synth.speak(u)
}

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined

/** Never reads Hindi script with an English voice: the result is not understandable. */
function findVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  const voices = synth?.getVoices() ?? []
  const match = (prefix: string) =>
    voices.find((v) => v.lang.replace('_', '-').toLowerCase().startsWith(prefix))
  if (lang === 'hi') return match('hi')
  if (lang === 'mixed') return match('hi') ?? match('en-in')
  return match('en-in') ?? match('en')
}

export function useHasVoice(lang: Lang): boolean {
  const [has, setHas] = useState(() => Boolean(findVoice(lang)))
  useEffect(() => {
    const update = () => setHas(Boolean(findVoice(lang)))
    update()
    synth?.addEventListener?.('voiceschanged', update)
    return () => synth?.removeEventListener?.('voiceschanged', update)
  }, [lang])
  return has
}

const readingMs = (text: string) => Math.min(4600, Math.max(1500, 700 + text.length * 42))

/** Speaks a line, or waits as long as it takes to read. Returns a cancel function. */
export function speakLine(
  text: string,
  lang: Lang,
  { voiceOn, operator, onDone }: { voiceOn: boolean; operator?: boolean; onDone: () => void },
): () => void {
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    window.clearTimeout(timer)
    onDone()
  }
  const voice = voiceOn ? findVoice(lang) : undefined
  // Some browsers never fire `end`, so speech always has a time limit as well.
  const timer = window.setTimeout(finish, voice ? readingMs(text) * 3 + 3000 : readingMs(text))
  if (voice && synth) {
    const u = new SpeechSynthesisUtterance(text)
    u.voice = voice
    u.lang = voice.lang
    u.pitch = operator ? 0.8 : 1.1
    u.rate = 1.1
    u.onend = () => window.setTimeout(finish, 250)
    u.onerror = () => window.setTimeout(finish, readingMs(text))
    synth.cancel()
    synth.speak(u)
  }
  return () => {
    finished = true
    window.clearTimeout(timer)
    if (voice) synth?.cancel()
  }
}

interface RecognitionResult {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>
}
export interface Recognition {
  lang: string
  interimResults: boolean
  onresult: ((e: RecognitionResult) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

export function createRecognition(): Recognition | null {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return Ctor ? new Ctor() : null
}
export const canListen =
  typeof window !== 'undefined' &&
  ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
