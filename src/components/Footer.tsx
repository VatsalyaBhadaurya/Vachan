import { COMPANY } from '../data/company'

export function Footer() {
  return (
    <footer className="night bg-ink">
      <div className="mx-auto grid max-w-[1280px] gap-x-12 gap-y-8 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1.6fr)_1fr_1fr]">
        <div>
          <p className="max-w-[34ch] text-xl font-bold">{COMPANY.name}</p>
          <p className="mt-2 text-muted">CIN {COMPANY.cin}</p>
        </div>
        <ul>
          <li><a className="link inline-flex min-h-11 items-center" href={COMPANY.phoneHref}>{COMPANY.phone}</a></li>
          <li><a className="link inline-flex min-h-11 items-center" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></li>
          <li><a className="link inline-flex min-h-11 items-center" href={COMPANY.site} target="_blank" rel="noreferrer">nextgenrl.com</a></li>
        </ul>
        <ul>
          <li><a className="link inline-flex min-h-11 items-center" href="#/privacy">Privacy, citation and credits</a></li>
          <li><a className="link inline-flex min-h-11 items-center" href={COMPANY.repo} target="_blank" rel="noreferrer">Source on GitHub</a></li>
        </ul>
        <p className="text-sm text-muted md:col-span-3">
          © 2026 {COMPANY.name}. Use of VACHAN requires a visible citation. This is a simulated demo, not an emergency service. In a real emergency, call your local emergency number.
        </p>
      </div>
    </footer>
  )
}
