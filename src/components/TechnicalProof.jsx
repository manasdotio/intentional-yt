import Link from 'next/link'
import { ArrowRight, ExternalLink } from 'lucide-react'
import { IS_LIVE_PRO_CHECKOUT } from '../config/constants'

const MODULES = [
  {
    id: 'filters',
    title: 'Filter channels & keywords',
    desc: 'Block noisy creators and clickbait titles in one click, or switch to Allowlist mode for study channels only.',
    lightImage: '/screenshots/product-filters-light.webp',
    darkImage: '/screenshots/product-filters-dark.webp',
    alt: 'Intentional YT Filters tab showing channel blocklist, keyword blocklist, and allowlist toggle',
    cta: { href: '/tools', label: 'Explore Focus Packs' }
  },
  {
    id: 'lock',
    title: 'Focus Lock & schedules',
    desc: 'Add a PIN or cooldown timer so blocks stick, and schedule distraction-free hours automatically.',
    lightImage: '/screenshots/product-lock-light.webp',
    darkImage: '/screenshots/product-lock-dark.webp',
    alt: 'Intentional YT Focus Lock Shield settings with cooldown delay, 4-Digit PIN, and scheduled sessions',
    cta: { href: '/tools/deep-work-youtube-mode', label: 'Deep Work setup' }
  },
  {
    id: 'beta',
    title: IS_LIVE_PRO_CHECKOUT ? 'Free core & optional Pro' : 'Free core & Beta Pro tools',
    desc: IS_LIVE_PRO_CHECKOUT
      ? 'Core blockers, filters, and daily limits stay free forever. Optional Pro adds Mindful Intent Gate and Study Mode.'
      : 'Core blockers, filters, and daily limits stay free forever. Mindful Intent Gate and Study Mode are unlocked free in Beta.',
    lightImage: '/screenshots/product-intent-light.webp',
    darkImage: '/screenshots/product-intent-dark.webp',
    alt: 'Intentional YT Mindful Intent Gate and Timed Focus Mode controls inside the BETA popup',
    cta: { href: '/pro', label: 'Compare Free vs. Pro' }
  }
]

const AUDIENCE_PATHS = [
  { href: '/for/students', label: 'Students' },
  { href: '/for/developers', label: 'Developers' },
  { href: '/for/adhd', label: 'ADHD Focus' },
  { href: '/for/parents', label: 'Parents' }
]

export default function TechnicalProof() {
  return (
    <section id="features" className="pillars-section" aria-labelledby="pillars-title">
      <div className="section-head">
        <h2 id="pillars-title" className="section-title">
          Built to stay out of your way.
        </h2>
        <p className="section-desc">
          Simple guardrails, minimal permissions, and zero tracking.
        </p>
      </div>

      <div className="pillars-grid">
        {MODULES.map((mod) => (
          <article className="pillar-card" key={mod.id}>
            <div className="pillar-media">
              <img
                src={mod.lightImage}
                alt={mod.alt}
                className="pillar-img-light"
                width="1080"
                height="1060"
                loading="lazy"
                decoding="async"
              />
              <img
                src={mod.darkImage}
                alt={mod.alt}
                className="pillar-img-dark"
                width="1080"
                height="1060"
                loading="lazy"
                decoding="async"
              />
            </div>

            <div className="pillar-body">
              <h3>{mod.title}</h3>
              <p className="pillar-desc">{mod.desc}</p>
              <div className="pillar-card-actions">
                <Link href={mod.cta.href} className="pillars-link">
                  <span>{mod.cta.label}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="proof-strip">
        <div className="proof-strip-item">
          <strong>Zero-flash blocking</strong>
          <span>Hides feeds before YouTube paints — no page-load flicker.</span>
        </div>
        <div className="proof-strip-item">
          <strong>YouTube-only &amp; 100% local</strong>
          <span>No account, no cloud sync, and 0% telemetry.</span>
        </div>
        <div className="proof-strip-links">
          <Link href="/privacy" className="pillars-link">
            <span>Privacy &amp; permissions</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <a
            href="https://github.com/manasdotio/intentional-yt"
            target="_blank"
            rel="noopener noreferrer"
            className="pillars-link"
          >
            <span>Source on GitHub</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="pillars-footer">
        <nav className="audience-inline" aria-label="Tailored setups by use case">
          <span className="audience-inline-label">Setups for:</span>
          {AUDIENCE_PATHS.map((item) => (
            <Link key={item.href} href={item.href} className="audience-inline-link">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  )
}
