import { InstallButton, InstallOptions } from './InstallActions'
import { APP_CONFIG } from '../config/constants'

export default function ClosingCta() {
  return (
    <section className="closing-calm" aria-labelledby="closing-title">
      <div className="closing-preview-wrap" aria-hidden="true">
        <div className="closing-preview-frame">
          <div className="closing-preview-bar">
            <span />
            <span>Dark mode · Native v{APP_CONFIG.version} popup</span>
          </div>
          <img
            src="/screenshots/hero-extension-dark.webp"
            alt=""
            width="1080"
            height="1060"
            loading="lazy"
          />
        </div>
      </div>
      <div className="closing-copy">
        <img src="/icons/icon.svg" alt="" width="48" height="48" />
        <h2 id="closing-title">Keep the videos.<br /><em>Keep your afternoon.</em></h2>
        <p>Free forever core for Chrome, Firefox, and Edge in 26 languages — 100% local privacy.</p>
        <InstallButton />
        <InstallOptions />
      </div>
    </section>
  )
}
