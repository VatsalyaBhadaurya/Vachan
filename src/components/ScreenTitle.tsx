import { useEffect, useRef, type ReactNode } from 'react'

/** Moves focus to the heading on navigation, so keyboard and screen reader users land on it. */
export function ScreenTitle({ title, children }: { title: string; children?: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])
  return (
    <div className="mb-5">
      <h1 ref={ref} tabIndex={-1} className="text-2xl font-bold sm:text-3xl">
        {title}
      </h1>
      {children && <p className="mt-1.5 max-w-[68ch] text-muted">{children}</p>}
    </div>
  )
}
