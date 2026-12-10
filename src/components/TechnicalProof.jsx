import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

const PILLARS = [
  {
    title: 'Zero-flash blocking',
    desc: 'Hides Shorts, Home feeds, and Up Next sidebars before YouTube paints—no distracting flicker when a page loads.',
    image: '/illustrations/pillar-zero-flash.jpg',
    alt: 'Editorial illustration of a teal divider cleanly blocking noisy cards from a calm video frame'
  },
  {
    title: 'Calm, flexible guardrails',
    desc: 'Choose search-first silence or a 15-video cap, neutralize loud clickbait thumbnails, and set a daily watch-time budget.',
    image: '/illustrations/pillar-calm-controls.jpg',
    alt: 'Editorial illustration of an hourglass, slider dial, and calm framed landscape'
  },
  {
    title: '100% local & free forever',
    desc: 'No account, no cloud sync, and zero telemetry. Core blockers and daily limits stay free forever on your own device.',
    image: '/illustrations/pillar-local-privacy.jpg',
    darkImage: '/illustrations/pillar-local-privacy-dark.jpg',
    alt: 'Editorial illustration of a padlock and desk lamp illuminating a self-contained browser window'
  }
]

const AUDIENCE_PATHS = [
  { href: '/for/students', label: 'Students', note: 'Study lectures & allowlists' },
  { href: '/for/developers', label: 'Developers', note: 'Docs & conference talks' },
  { href: '/for/adhd', label: 'ADHD Focus', note: 'PIN locks & friction delays' },
  { href: '/for/parents', label: 'Parents', note: 'Channel filters & Shorts off' }
]

export default function TechnicalProof() {
  return (
    <section id="features" className="pillars-section" aria-labelledby="pillars-title">
      <div className="section-head">
        <h2 id="pillars-title" className="section-title">
          Built to stay out of your way.
        </h2>
        <p className="section-desc">
          Three simple ideas behind Intentional YT—no bloat, no accounts, and no tracking.
        </p>
      </div>

      <div className="pillars-grid">
        {PILLARS.map((pillar) => (
          <article className="pillar-card" key={pillar.title}>
            <div className={`pillar-art ${pillar.darkImage ? 'has-native-dark' : ''}`}>
              <img
                src={pillar.image}
                alt={pillar.alt}
                className={pillar.darkImage ? 'pillar-img-light' : undefined}
                width="1280"
                height="960"
                loading="lazy"
              />
              {pillar.darkImage && (
                <img
                  src={pillar.darkImage}
                  alt={pillar.alt}
                  className="pillar-img-dark"
                  width="1280"
                  height="960"
                  loading="lazy"
                />
              )}
            </div>
            <h3>{pillar.title}</h3>
            <p>{pillar.desc}</p>
          </article>
        ))}
      </div>

      <div className="pillars-footer-links">
        <Link href="/pro" className="pillars-link">
          <span>Compare Free vs. Pro</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
        <Link href="/privacy" className="pillars-link">
          <span>Privacy &amp; permissions</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
        <Link href="/tools" className="pillars-link">
          <span>Explore Focus Tools</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      <div className="audience-strip" aria-label="Tailored setups by use case">
        <span className="audience-strip-title">Tailored setups</span>
        <div className="audience-strip-grid">
          {AUDIENCE_PATHS.map((item) => (
            <Link key={item.href} href={item.href} className="audience-link">
              <strong>{item.label}</strong>
              <span>{item.note}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
