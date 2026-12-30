import { useEffect } from 'react'
import { ClockControl } from './components/ClockControl'
import { DemoBar } from './components/DemoBar'
import { Footer } from './components/Footer'
import { JourneyStrip } from './components/JourneyStrip'
import { markStep } from './lib/journey'
import { useDemo } from './lib/useDemo'
import { go, useRoute, type Route } from './lib/useRoute'
import { CallScreen } from './screens/CallScreen'
import { EmergencyScreen } from './screens/EmergencyScreen'
import { HomeScreen } from './screens/HomeScreen'
import { HowScreen } from './screens/HowScreen'
import { MapScreen } from './screens/MapScreen'
import { PrivacyScreen } from './screens/PrivacyScreen'

const NAV: { route: Route; label: string }[] = [
  { route: 'call', label: 'Calls' },
  { route: 'map', label: 'Live map' },
  { route: 'emergency', label: 'Emergency' },
  { route: 'how', label: 'How it works' },
]

export function App() {
  const route = useRoute()
  const demo = useDemo()
  const inDemo = demo.step !== null
  const home = route === 'home'
  useEffect(() => {
    if (!inDemo && (route === 'map' || route === 'how')) markStep(route)
  }, [route, inDemo])
  const leaveDemo = () => inDemo && demo.skip()

  return (
    <>
      <p className="night sticky top-0 z-30 bg-ink px-4 py-1.5 text-center text-sm font-semibold">
        Simulated hospitals. No real calls are made.
      </p>
      <div className="relative">
        <header
          className={`mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-2 px-4 py-4 sm:px-6 ${home ? 'absolute inset-x-0 top-0 z-10' : ''}`}
        >
          <a href="#/home" onClick={leaveDemo} className="flex items-baseline gap-2" aria-label="VACHAN home">
            <span className="text-2xl font-extrabold">VACHAN</span>
            <span lang="hi" className="text-lg">वचन</span>
          </a>
          <nav aria-label="Screens" className="order-4 w-full lg:order-2 lg:w-auto lg:flex-1">
            <ul className="-mx-1.5 flex justify-between sm:justify-start sm:gap-2">
              {NAV.map(({ route: r, label }) => (
                <li key={r}>
                  <a
                    href={`#/${r}`}
                    aria-current={route === r ? 'page' : undefined}
                    onClick={leaveDemo}
                    className={`flex min-h-11 items-center whitespace-nowrap border-b-2 px-1.5 font-semibold sm:px-3 ${
                      route === r ? 'border-text' : 'border-transparent hover:border-text/40'
                    }`}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {(route === 'map' || route === 'emergency') && (
            <div className="order-3">
              <ClockControl locked={inDemo} />
            </div>
          )}
          {!home && (
            <button type="button" className="btn btn-primary order-2 ml-auto lg:order-4 lg:ml-0" onClick={demo.start} disabled={inDemo}>
              Play demo
            </button>
          )}
        </header>

        {home ? (
          <main>
            <HomeScreen onDemo={demo.start} />
          </main>
        ) : (
          <main className={`mx-auto max-w-[1280px] px-4 pt-4 sm:px-6 ${inDemo ? 'pb-44' : 'pb-16'}`}>
            {route === 'map' && <MapScreen key={demo.run} locked={inDemo} />}
            {route === 'call' && <CallScreen />}
            {route === 'emergency' && <EmergencyScreen locked={inDemo} />}
            {route === 'how' && <HowScreen />}
            {route === 'privacy' && <PrivacyScreen />}
          </main>
        )}
      </div>

      {!inDemo && (
        <>
          <JourneyStrip />
          <Footer />
        </>
      )}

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
