import { useSyncExternalStore } from 'react'
import { go, type Route } from './useRoute'

export type StepId = 'call' | 'choose' | 'emergency' | 'map' | 'why' | 'how'

export const STEPS: { id: StepId; label: string; route: Route; anchor?: string }[] = [
  { id: 'call', label: 'Answer the call', route: 'home', anchor: 'hero-title' },
  { id: 'choose', label: 'Choose a hospital', route: 'home', anchor: 'choice-title' },
  { id: 'emergency', label: 'Run an emergency', route: 'emergency' },
  { id: 'map', label: 'Watch the live map', route: 'map' },
  { id: 'why', label: 'See why it matters', route: 'home', anchor: 'why-title' },
  { id: 'how', label: 'Check how it works', route: 'how' },
]

/** What this visitor has tried. Kept in memory only, so a reload clears it. */
let done: ReadonlySet<StepId> = new Set()
const listeners = new Set<() => void>()

export function markStep(id: StepId) {
  if (done.has(id)) return
  done = new Set([...done, id])
  listeners.forEach((l) => l())
}

export const nextStep = (seen: ReadonlySet<StepId>) => STEPS.find((s) => !seen.has(s.id))

export const useJourney = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => done,
  )

export function goToStep(id: StepId) {
  const step = STEPS.find((s) => s.id === id)!
  go(step.route)
  // Wait for the new screen to draw before looking for the place to scroll to.
  window.setTimeout(() => {
    const target = step.anchor && document.getElementById(step.anchor)
    if (!target) return window.scrollTo(0, 0)
    target.tabIndex = -1
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'start' })
  }, 80)
}
