'use client'

import { InstallButton, InstallOptions } from './InstallActions'
import { useTheme } from '../context/ThemeContext'
import { APP_CONFIG } from '../config/constants'

export default function ClosingCta() {
  const { theme, mounted } = useTheme()
  const activeSrc = mounted && theme === 'dark'
    ? '/screenshots/hero-extension-dark.webp'
    : '/screenshots/hero-extension-light.webp'

  return (
    <section className="closing-calm" aria-labelledby="closing-title">
      <div className="closing-preview-wrap" aria-hidden="true">
        <div className="closing-preview-frame">
          <div className="closing-preview-bar">
            <span className="closing-preview-dot" />
            <span>{mounted && theme === 'dark' ? 'Dark' : 'Light'} mode · Native v{APP_CONFIG.version} popup (BETA)</span>
          </div>
          <img
            src={activeSrc}
            alt=""
            width="1080"
            height="1060"
            loading="eager"
          />
        </div>
      </div>

      <div className="closing-copy">
        <img src="/icons/icon.svg" alt="" width="44" height="44" />
        <h2 id="closing-title">Keep the videos. Keep your afternoon.</h2>
        <p>
          Free forever core for Chrome, Firefox, and Edge in 26 languages — 100% local privacy with zero account required.
        </p>
        <InstallButton />
        <InstallOptions id="install-options" />
      </div>
    </section>
  )
}
