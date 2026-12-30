import { useEffect, useState } from 'react'

export const ROUTES = ['home', 'map', 'call', 'emergency', 'how', 'privacy'] as const
export type Route = (typeof ROUTES)[number]

const read = (): Route => {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return ROUTES.find((r) => r === hash) ?? 'home'
}

export const go = (route: Route) => {
  window.location.hash = `/${route}`
}

export function useRoute(): Route {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const update = () => setRoute(read())
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  return route
}
