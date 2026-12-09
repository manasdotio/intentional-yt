'use client'

import React from 'react'
import Link from 'next/link'
import { Lock, ShieldCheck } from 'lucide-react'
import { APP_CONFIG, IS_LIVE_PRO_CHECKOUT } from '../config/constants'
import { CopyDesktopLinkButton, InstallAlsoBar, InstallButton, useInstallTarget } from './InstallActions'
import HeroStage from './HeroStage'

export default function Hero() {
  const target = useInstallTarget()
  const isMobile = target?.id === 'mobile'

  return (
    <section className="hero-calm" aria-labelledby="hero-heading">
      <div className="hero-copy">
        <h1 className="hero-title" id="hero-heading">
          Keep the videos. Lose the rabbit holes.
        </h1>
        <p className="hero-subtitle">{APP_CONFIG.description}</p>

        <div className="hero-actions">
          <InstallButton primary />
          {isMobile ? (
            <CopyDesktopLinkButton />
          ) : (
            <a href="#demo" className="hero-workbench-link">
              <span>Try live workbench</span>
              <span aria-hidden="true">↓</span>
            </a>
          )}
        </div>

        <InstallAlsoBar />

        <div className="hero-trust-row">
          <span className="hero-trust-item">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Free core forever · No account needed</span>
          </span>
          <span className="hero-trust-item">
            <Lock size={15} aria-hidden="true" />
            <span>Zero telemetry · youtube.com only</span>
          </span>
          <Link href="/pro" className="hero-pro-link">
            {IS_LIVE_PRO_CHECKOUT ? 'Optional Pro ($14.99 once)' : 'Open Pro Preview (Free Beta)'}
          </Link>
        </div>
      </div>

      <HeroStage />
    </section>
  )
}
