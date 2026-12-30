import { formatClock, formatDay } from '../lib/format'
import type { Speed } from '../state/reducer'
import { useStore } from '../state/store'

const SPEEDS: { speed: Speed; label: string; name: string }[] = [
  { speed: 1, label: '1x', name: 'Run clock at normal speed' },
  { speed: 60, label: '60x', name: 'Run clock 60 times faster' },
  { speed: 0, label: 'Pause', name: 'Pause clock' },
]

export function ClockControl({ locked }: { locked: boolean }) {
  const { state, dispatch } = useStore()
  return (
    <div className="flex items-center gap-3">
      <div className="leading-tight">
        <div className="text-xs text-muted">Simulated {formatDay(state.now).toLowerCase()}</div>
        <div className="text-xl font-bold">{formatClock(state.now)}</div>
      </div>
      <div className="seg" role="group" aria-label="Simulated clock speed">
        {SPEEDS.map(({ speed, label, name }) => (
          <button
            key={speed}
            type="button"
            aria-label={name}
            aria-pressed={state.speed === speed}
            disabled={locked}
            onClick={() => dispatch({ type: 'speed', speed })}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
