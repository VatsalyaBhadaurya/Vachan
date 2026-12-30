import type { KeyboardEvent } from 'react'
import { confidence, overallConfidence } from '../engine/confidence'
import { RESOURCES } from '../engine/config'
import type { Hospital } from '../data/hospitals'
import { percent } from '../lib/format'

const R = 44
const GAP = 7

const point = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180
  return [r * Math.cos(a), r * Math.sin(a)] as const
}
export const arc = (from: number, to: number, r: number) => {
  const [x1, y1] = point(from, r)
  const [x2, y2] = point(to, r)
  return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`
}

/** Warm when certain, grey when not. Width and pattern change too, never colour alone. */
export const freshColor = (conf: number) =>
  `color-mix(in oklab, var(--color-fresh) ${Math.round(Math.min(1, conf / 0.9) * 100)}%, var(--color-stale))`

/** Six arcs, one per resource, clockwise from the top in the order of RESOURCES. */
export function ConfidenceRing({ hospital, now }: { hospital: Hospital; now: number }) {
  return (
    <>
      {RESOURCES.map((r, i) => {
        const answer = hospital.answers[r]
        const conf = confidence(answer, r, hospital.history, now)
        const from = i * 60 + GAP / 2
        const to = (i + 1) * 60 - GAP / 2
        const known = answer && answer.status !== 'unknown'
        const [cx, cy] = point((from + to) / 2, R)
        return (
          <g key={r}>
            <path
              d={arc(from, to, R)}
              fill="none"
              stroke={known ? freshColor(conf) : 'var(--color-stale)'}
              strokeWidth={known ? 3 + conf * 10 : 3}
              strokeDasharray={known ? undefined : '2 6'}
            />
            {answer?.status === 'no' && (
              <g transform={`translate(${cx} ${cy})`}>
                <circle r="10" fill="var(--color-ink)" />
                <path d="M-5-5 5 5M5-5-5 5" stroke={freshColor(conf)} strokeWidth="3.5" />
              </g>
            )}
          </g>
        )
      })}
    </>
  )
}

interface Props {
  hospitals: Hospital[]
  now: number
  ringing: string[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  incident?: { x: number; y: number } | null
  routeTo?: string | null
  ranks?: Record<string, number>
}

export function DistrictMap({
  hospitals, now, ringing, selectedId, onSelect, incident, routeTo, ranks,
}: Props) {
  const target = hospitals.find((h) => h.id === routeTo)
  const bend =
    incident && target
      ? {
          x: (incident.x + target.x) / 2 - (target.y - incident.y) * 0.14,
          y: (incident.y + target.y) / 2 + (target.x - incident.x) * 0.14,
        }
      : null

  return (
    <svg
      viewBox="0 0 1000 730"
      className="night block h-auto w-full rounded-2xl bg-panel"
      role="group"
      aria-label="Map of a fictional district with eight fictional hospitals"
    >
      <g aria-hidden="true" fill="none">
        <path
          d="M70 160C150 60 330 30 520 34S880 60 940 190s-10 250-20 330-150 170-330 180-390 10-480-90S-10 260 70 160Z"
          fill="#1a302d"
          stroke="var(--color-line)"
          strokeWidth="2"
          strokeDasharray="10 7"
        />
        <path
          d="M395 34C370 150 455 210 415 300S230 420 235 520s-40 120-60 150"
          stroke="#2c5552"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <g stroke="#3b5652" strokeWidth="3">
          <path d="M250 185Q380 240 500 345T860 440" />
          <path d="M535 110Q500 220 500 345T560 540" />
          <path d="M130 470Q320 400 500 345T775 185" />
          <path d="M315 620Q430 600 560 540T860 440" />
          <path d="M130 470Q200 580 315 620M250 185Q390 120 535 110T775 185M250 185Q150 320 130 470" />
        </g>
        <text x="640" y="655" fill="var(--color-muted)" className="map-name" style={{ fontWeight: 400 }}>
          Neelvan district (fictional)
        </text>
      </g>

      {incident && target && bend && (
        <path
          className="route"
          pathLength={1}
          d={`M${incident.x} ${incident.y}Q${bend.x} ${bend.y} ${target.x} ${target.y}`}
          fill="none"
          stroke="var(--color-text)"
          strokeWidth="7"
          strokeLinecap="round"
        />
      )}

      {hospitals.map((h) => {
        const overall = overallConfidence(h, now)
        const isRinging = ringing.includes(h.id)
        const rank = ranks?.[h.id]
        const activate = onSelect && {
          role: 'button',
          tabIndex: 0,
          'aria-pressed': selectedId === h.id,
          onClick: () => onSelect(h.id),
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onSelect(h.id)
            }
          },
        }
        return (
          <g
            key={h.id}
            transform={`translate(${h.x} ${h.y})`}
            className={onSelect ? 'map-node' : undefined}
            aria-label={`${h.name}: average confidence ${percent(overall)}${isRinging ? ', ringing' : ''}${rank ? `, rank ${rank}` : ''}`}
            {...(activate ?? { role: 'img' })}
          >
            {isRinging && (
              <>
                <circle className="ring-out" r={R + 6} fill="none" stroke="var(--color-text)" strokeWidth="4" />
                <circle className="ring-out" style={{ animationDelay: '.7s' }} r={R + 6} fill="none" stroke="var(--color-text)" strokeWidth="4" />
              </>
            )}
            <circle r={R + 7} fill="var(--color-ink)" />
            <circle
              className="map-focus"
              r={R + 13}
              fill="none"
              stroke={selectedId === h.id ? 'var(--color-text)' : 'transparent'}
              strokeWidth="3"
            />
            <ConfidenceRing hospital={h} now={now} />
            <text textAnchor="middle" y="2" fill="var(--color-text)" className="map-code">
              {h.code}
            </text>
            <text textAnchor="middle" y="23" fill="var(--color-muted)" className="map-pct">
              {percent(overall)}
            </text>
            <text
              textAnchor="middle"
              y={R + 36}
              fill="var(--color-text)"
              stroke="#1a302d"
              strokeWidth="5"
              paintOrder="stroke"
              className="map-name"
            >
              {h.short}
            </text>
            {rank && (
              <g transform={`translate(${R + 6} ${-R - 6})`}>
                <circle r="18" fill="var(--color-text)" />
                <text textAnchor="middle" y="8" fill="var(--color-ink)" fontSize="23" fontWeight="700">
                  {rank}
                </text>
              </g>
            )}
          </g>
        )
      })}

      {incident && (
        <g transform={`translate(${incident.x} ${incident.y})`} role="img" aria-label="Location of the emergency">
          <path d="M0-24 24 0 0 24-24 0Z" fill="var(--color-text)" stroke="var(--color-ink)" strokeWidth="4" />
          <path d="M0-11V3M0 8v4" stroke="var(--color-ink)" strokeWidth="5" />
        </g>
      )}
    </svg>
  )
}
