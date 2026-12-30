import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from 'react'
import { useRoute } from '../lib/useRoute'
import { initialState, reducer, type Action, type State } from './reducer'

const TICK_MS = 250
export const RING_MS = 3200
const SHOW_RANKING_MS = 3200

interface Store {
  state: State
  dispatch: Dispatch<Action>
  /** Rings a hospital, then stores its simulated answers. */
  placeCall: (id: string) => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState)
  const timers = useRef(new Set<number>())

  // Away from the map and ranking nobody can see time pass, so it runs at normal speed.
  const route = useRoute()
  const speed = route === 'map' || route === 'emergency' ? state.speed : Math.min(state.speed, 1)

  useEffect(() => {
    if (speed === 0) return
    let last = performance.now()
    const id = window.setInterval(() => {
      const t = performance.now()
      // A hidden tab throttles timers. Cap the step so hours do not jump past.
      const seconds = Math.min(1, (t - last) / 1000)
      last = t
      dispatch({ type: 'tick', minutes: (seconds * speed) / 60 })
    }, TICK_MS)
    return () => window.clearInterval(id)
  }, [speed])

  // Emergency sequence: show the ranking, ring the top three, then re-rank.
  const phase = state.emergency?.phase
  useEffect(() => {
    if (phase === 'ranked') {
      const id = window.setTimeout(() => dispatch({ type: 'emergencyRecall' }), SHOW_RANKING_MS)
      return () => window.clearTimeout(id)
    }
    if (phase === 'calling') {
      const id = window.setTimeout(() => dispatch({ type: 'emergencyRecallDone' }), RING_MS)
      return () => window.clearTimeout(id)
    }
  }, [phase])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((id) => window.clearTimeout(id))
  }, [])

  const placeCall = useCallback((id: string) => {
    dispatch({ type: 'callStart', id })
    const timer = window.setTimeout(() => {
      timers.current.delete(timer)
      dispatch({ type: 'callDone', id })
    }, RING_MS)
    timers.current.add(timer)
  }, [])

  const store = useMemo(() => ({ state, dispatch, placeCall }), [state, placeCall])
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore needs a StoreProvider')
  return store
}
