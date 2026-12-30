import { ClockControl } from './components/ClockControl'
import { DemoBar } from './components/DemoBar'
import { useDemo } from './lib/useDemo'
import { go, useRoute, type Route } from './lib/useRoute'
import { CallScreen } from './screens/CallScreen'
import { EmergencyScreen } from './screens/EmergencyScreen'
import { HowScreen } from './screens/HowScreen'
import { MapScreen } from './screens/MapScreen'

const NAV: { route: Route; label: string }[] = [
  { route: 'map', label: 'Live map' },
  { route: 'call', label: 'Calls' },
  { route: 'emergency', label: 'Emergency' },
  { route: 'how', label: 'How it works' },
]

export function App() {
  const route = useRoute()
  const demo = useDemo()
  const inDemo = demo.step !== null

  return (
    <>
      <p className="sticky top-0 z-30 border-b border-line bg-ink px-4 py-1.5 text-center text-sm font-semibold">
        Simulated hospitals. No real calls are made.
      </p>
      <header className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-4 sm:px-6">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-extrabold">VACHAN</span>
          <span lang="hi" className="text-lg text-muted">वचन</span>
        </div>
        <nav aria-label="Screens" className="order-4 w-full lg:order-2 lg:w-auto lg:flex-1">
          <ul className="flex justify-between gap-1 sm:justify-start sm:gap-2">
            {NAV.map(({ route: r, label }) => (
              <li key={r}>
                <a
                  href={`#/${r}`}
                  aria-current={route === r ? 'page' : undefined}
                  onClick={() => inDemo && demo.skip()}
                  className={`flex min-h-11 items-center whitespace-nowrap border-b-2 px-1.5 font-semibold sm:px-3 ${
                    route === r ? 'border-text' : 'border-transparent text-muted hover:text-text'
                  }`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="order-3">
          <ClockControl locked={inDemo} />
        </div>
        <button type="button" className="btn btn-primary order-2 ml-auto lg:order-4 lg:ml-0" onClick={demo.start} disabled={inDemo}>
          Play demo
        </button>
      </header>

      <main className={`mx-auto max-w-[1280px] px-4 pt-2 sm:px-6 ${inDemo ? 'pb-44' : 'pb-12'}`}>
        {route === 'map' && <MapScreen key={demo.run} locked={inDemo} />}
        {route === 'call' && <CallScreen />}
        {route === 'emergency' && <EmergencyScreen locked={inDemo} />}
        {route === 'how' && <HowScreen />}
      </main>

      {demo.step !== null && (
        <DemoBar
          step={demo.step}
          onSkip={() => {
            demo.skip()
            go('map')
          }}
        />
      )}
    </>
  )
}
