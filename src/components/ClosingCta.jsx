'use client'

import { Check } from 'lucide-react'
import { InstallButton, InstallOptions } from './InstallActions'
import { IS_LIVE_PRO_CHECKOUT } from '../config/constants'

const GUARANTEES = [
  'Zero-flash document_start CSS blocking',
  '100% local storage with 0% telemetry',
  IS_LIVE_PRO_CHECKOUT
    ? 'Core features free forever · Optional Pro ($14.99 once)'
    : 'Free core forever · Pro tools unlocked in Beta'
]

export default function ClosingCta() {
  return (
    <section className="closing-band" aria-labelledby="closing-title">
      <div className="closing-band-copy">
        <h2 id="closing-title">Use YouTube on your terms.</h2>
        <p>
          Install in seconds for Chrome, Firefox, or Edge across 26 languages—no account or sign-up required.
        </p>

        <div className="closing-band-actions">
          <InstallButton primary />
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
