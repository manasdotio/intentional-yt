import { Play } from 'lucide-react'
import PreviewButton from './PreviewButton'
import { APP_CONFIG } from '../config/constants'
import { InstallAlsoBar, InstallButton } from './InstallActions'

export default function Hero() {
  return (
    <section className="hero-calm" aria-labelledby="hero-heading">
      <div className="hero-copy">
        <h1 className="hero-title" id="hero-heading">YouTube without the distractions.</h1>
        <p className="hero-subtitle">{APP_CONFIG.description}</p>
        <div className="hero-actions">
          <InstallButton primary />
          <PreviewButton className="btn btn-secondary" content="walkthrough">
            <Play size={15} fill="currentColor" aria-hidden="true" />
            Watch demo · 1:09
          </PreviewButton>
        </div>
        <InstallAlsoBar />
      </div>
    </section>
  )
}
