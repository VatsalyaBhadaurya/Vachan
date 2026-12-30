import { DEMO_STEPS } from '../lib/useDemo'

export function DemoBar({ step, onSkip }: { step: number; onSkip: () => void }) {
  return (
    <aside
      aria-label="Guided demo"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-raised px-4 pb-4 pt-3 sm:px-6"
    >
      <div className="mx-auto flex max-w-[1280px] items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex gap-1" aria-hidden="true">
            {DEMO_STEPS.map((_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-text' : 'bg-line'}`} />
            ))}
          </div>
          <p className="min-h-[4.5em] font-semibold sm:min-h-0 sm:text-lg" aria-live="polite">
            {DEMO_STEPS[step].caption}
          </p>
        </div>
        <button type="button" className="btn shrink-0" onClick={onSkip}>Skip demo</button>
      </div>
    </aside>
  )
}
