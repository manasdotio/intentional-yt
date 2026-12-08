import React from 'react'
import Link from 'next/link'
import { InstallButton, InstallOptions } from './InstallActions'
import HeroShowcase from './HeroShowcase'
import { APP_CONFIG, IS_LIVE_PRO_CHECKOUT } from '../config/constants'

export default function Hero() {
  return (
    <section className="hero hero-welcome" aria-labelledby="hero-heading">
      <div className="hero-copy">
        <div className="hero-kicker">
          <span className="hero-kicker-dot" aria-hidden="true" />
          <span>Daily watch limits · 15-video cap · Zero telemetry</span>
        </div>
        <h1 className="hero-title" id="hero-heading">
          Block YouTube Shorts.<br />
          <span className="hero-title-calm">Keep your focus.</span>
        </h1>
        <p className="hero-subtitle">
          {APP_CONFIG.description}
        </p>
        <div className="hero-actions">
          <InstallButton />
          <a href="#demo" className="hero-demo-link">
            <span className="hero-demo-play" aria-hidden="true">▶</span>
            Try live simulator
          </a>
        </div>
        <InstallOptions id="install-options" />
        <ul className="hero-scan-strip" aria-label="Key facts">
          <li className="hero-scan-chip">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6Z" /><path d="m8 12 3 3 5-6" />
            </svg>
            <span>Free core forever</span>
          </li>
          <li className="hero-scan-chip">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>0% telemetry</span>
          </li>
          <li className="hero-scan-chip">
            <Link href="/pro">{IS_LIVE_PRO_CHECKOUT ? 'Optional Pro ($14.99 once)' : 'Pro Preview (Free Beta)'}</Link>
          </li>
        </ul>
      </div>
      <HeroShowcase />
    </section>
  )
}
