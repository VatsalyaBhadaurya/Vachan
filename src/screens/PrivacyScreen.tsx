import type { ReactNode } from 'react'
import { ScreenTitle } from '../components/ScreenTitle'
import { CITATION, COMPANY } from '../data/company'
import { PHOTOS } from '../data/photos'

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className="link" href={href} target="_blank" rel="noreferrer">{children}</a>
)

/** Keep this in step with PRIVACY.md and LICENSE. */
export function PrivacyScreen() {
  return (
    <div className="max-w-[68ch] space-y-9 [overflow-wrap:anywhere]">
      <ScreenTitle title="Privacy, citation and credits">
        Last updated 30 December 2026. VACHAN is run by {COMPANY.name}, CIN {COMPANY.cin}.
      </ScreenTitle>

      <section>
        <h2 className="text-xl font-bold">Privacy</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li><strong>No account, cookies, ads or analytics.</strong> Your progress and the simulated records stay in this page and vanish when you reload it.</li>
          <li><strong>In a Live AI call, the text of what you say or type is sent to an AI provider</strong> through our server, so it can reply. The provider is Google (Gemini) or, if we switch, Anthropic (Claude). It may keep and review that text under its own terms. We do not save or log it.</li>
          <li><strong>We never receive your voice recording.</strong> Your browser turns speech into text, and some browsers, including Chrome, send the audio to their own service to do that. Use the keyboard to avoid this.</li>
          <li><strong>Your IP address</strong> is held briefly in our server’s memory to stop abuse. Our hosts, GitHub and Cloudflare, also handle it to deliver the site.</li>
          <li><strong>Please do not enter real patient or hospital details.</strong> This is a simulated demo.</li>
        </ul>
        <p className="mt-3">
          For questions, or to ask about or remove personal data, write to <a className="link" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> or call <a className="link" href={COMPANY.phoneHref}>{COMPANY.phone}</a>.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold">Using or citing VACHAN</h2>
        <p className="mt-2">
          VACHAN belongs to {COMPANY.name}. You may use, copy or adapt it only with a visible citation. Nobody else may claim it as their own work. The full terms are in the <Out href={`${COMPANY.repo}/blob/main/LICENSE`}>licence</Out>.
        </p>
        <p className="mt-3 rounded-xl bg-raised p-4">{CITATION}</p>
      </section>

      <section>
        <h2 className="text-xl font-bold">Photo credits</h2>
        <p className="mt-2">
          The photos are real and openly licensed, and keep their own licences. We resized them. The people shown have no link to VACHAN and do not endorse it.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          {Object.values(PHOTOS).map((p) => (
            <li key={p.file}>
              <Out href={p.source}>{p.title}</Out>, by {p.author}, <Out href={p.licenseUrl}>{p.license}</Out>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
