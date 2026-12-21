'use client'

import { Check } from 'lucide-react'
import { InstallButton, InstallOptions } from './InstallActions'
import { IS_LIVE_PRO_CHECKOUT } from '../config/constants'

const GUARANTEES = [
  'Hidden feeds stay out of sight as YouTube loads',
  'Your settings and watch time stay in your browser',
  IS_LIVE_PRO_CHECKOUT
    ? 'Core features free forever · Optional Pro ($14.99 once)'
    : 'Free blockers and daily limits, plus a free preview of Pro'
]

export default function ClosingCta() {
  return (
    <section className="closing-band" aria-labelledby="closing-title">
      <div className="closing-band-copy">
        <h2 id="closing-title">Use YouTube on your terms.</h2>
        <p>
          Choose what to hide and change it anytime. Available in 26 languages, with no account required.
        </p>

        <div className="closing-band-actions">
          <InstallButton />
        </div>

        <InstallOptions id="install-options" />
      </div>

      <ul className="closing-band-list" aria-label="Core commitments">
        {GUARANTEES.map((item) => (
          <li key={item}>
            <Check size={16} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
