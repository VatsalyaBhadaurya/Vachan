import { useLayoutEffect, useRef } from 'react'

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Slides rows from their old place to their new one when the order changes. */
export function useFlip(order: string[]) {
  const rows = useRef(new Map<string, HTMLElement>())
  const tops = useRef(new Map<string, number>())
  const key = order.join()
  useLayoutEffect(() => {
    rows.current.forEach((el, id) => {
      const top = el.offsetTop
      const before = tops.current.get(id)
      if (before !== undefined && before !== top && !prefersReducedMotion()) {
        el.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }], {
          duration: 700,
          easing: 'cubic-bezier(.2,.8,.2,1)',
        })
      }
      tops.current.set(id, top)
    })
  }, [key])
  return (id: string) => (el: HTMLElement | null) => {
    if (el) rows.current.set(id, el)
    else rows.current.delete(id)
  }
}
