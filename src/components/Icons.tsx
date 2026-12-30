const PATHS = {
  phone:
    'M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.4.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.500c.6 0 1 .4 1 1 0 1.2.2 2.5.6 3.6.1.4 0 .8-.2 1z',
  mic: 'M12 14.500a3.5 3.5 0 0 0 3.5-3.500V5.500a3.5 3.5 0 1 0-7 0V11a3.5 3.5 0 0 0 3.5 3.500Zm6.5-4.300a.9.9 0 0 0-1.8 0v.8a4.7 4.7 0 0 1-9.4 0v-.8a.9.9 0 0 0-1.8 0v.8a6.5 6.5 0 0 0 5.6 6.400v2.300H8.800a.9.9 0 0 0 0 1.800h6.400a.9.9 0 0 0 0-1.800h-2.300v-2.300a6.5 6.5 0 0 0 5.6-6.400z',
  keyboard:
    'M4 5.500h16A2.5 2.5 0 0 1 22.5 8v8a2.5 2.5 0 0 1-2.5 2.500H4A2.5 2.5 0 0 1 1.5 16V8A2.5 2.5 0 0 1 4 5.500ZM5 8.500v2h2v-2Zm4 0v2h2v-2Zm4 0v2h2v-2Zm4 0v2h2v-2Zm-12 4v2h2v-2Zm4 0v2h6v-2Zm8 0v2h2v-2Z',
  speaker:
    'M3 9.500v5h3.500L11 19V5L6.5 9.500Zm10.5-1.700v1.900a2.5 2.5 0 0 1 0 4.600v1.900a4.3 4.3 0 0 0 0-8.400Zm0-3.700v1.900a6.2 6.2 0 0 1 0 12v1.900a8 8 0 0 0 0-15.800Z',
  play: 'M7 4.500v15l12.5-7.500z',
  pause: 'M6.5 4.500h4v15h-4zm7 0h4v15h-4z',
}

export function Icon({ name, off, className = 'size-6' }: { name: keyof typeof PATHS; off?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d={PATHS[name]} />
      {off && <path d="M4 3 21 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
    </svg>
  )
}
