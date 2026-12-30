import { ClockControl } from './components/ClockControl'
import { MapScreen } from './screens/MapScreen'

export function App() {
  return (
    <main className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6">
      <p className="mb-4">Simulated hospitals. No real calls are made.</p>
      <ClockControl locked={false} />
      <MapScreen locked={false} />
    </main>
  )
}
