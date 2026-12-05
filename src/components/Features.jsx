'use client'
import { useRef, useState } from 'react'
import { Check } from 'lucide-react'

const features = [
  {
    key: 'limits',
    label: 'Daily limits',
    title: 'Decide when to call it a day.',
    copy: 'Playback pauses once you hit your daily budget. Only active watching counts — background or idle tabs never drain your limit.',
    bullets: [
      'Counts active watch time across tabs',
      '5-minute warning before playback pauses',
      'Resets daily at 4:00 AM (configurable)'
    ],
    alt: 'Intentional YT Focus tab showing a 45-minute daily limit and 30-minute break reminder'
  },
  {
    key: 'filters',
    label: 'Channel filters',
    title: 'Skip the channels you’re tired of seeing.',
    copy: 'Hide specific creators or clickbait words across your feeds and search results, or flip into Study Allowlist mode.',
    bullets: [
      'Block channels without signing in',
      'Filter video titles by keyword or spoiler',
      'Switch to Allowlist Mode for deep study'
    ],
    alt: 'Intentional YT Filters tab showing @examplecreator channel block and spoiler keyword filter'
  },
  {
    key: 'schedule',
    label: 'Focus schedules',
    title: 'Keep YouTube out of study hours.',
    copy: 'Pick recurring weekday blocks or toggle 1-click schedules for work, quiet evenings, and sleep.',
    bullets: [
      '1-click Deep Work, Evening & Night profiles',
      'Custom days and recurring time windows',
      'Pair with 4-digit PIN Focus Lock + cooldown'
    ],
    alt: 'Intentional YT Scheduled Focus Sessions showing Deep Work Mon-Fri 9a-5p profile active'
  }
]

export default function Features() {
  const [selected, setSelected] = useState(0)
  const tabs = useRef([])
  const feature = features[selected]

  function navigate(event, index) {
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % 3
        : event.key === 'ArrowLeft'
          ? (index + 2) % 3
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? 2
              : null
    if (next === null) return
    event.preventDefault()
    setSelected(next)
    tabs.current[next]?.focus()
  }

  return (
    <section id="features" className="real-features">
      <div className="section-head">
        <h2 className="section-title">A few controls that make a difference.</h2>
        <p className="section-desc">Use what you need. Leave the rest alone.</p>
      </div>

      <div className="real-feature-tabs" role="tablist" aria-label="Extension features">
        {features.map((item, index) => (
          <button
            type="button"
            key={item.key}
            ref={(el) => { tabs.current[index] = el }}
            role="tab"
            id={'feature-tab-' + item.key}
            aria-controls={'feature-panel-' + item.key}
            aria-selected={selected === index}
            tabIndex={selected === index ? 0 : -1}
            onClick={() => setSelected(index)}
            onKeyDown={(event) => navigate(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        className="real-feature-panel"
        key={feature.key}
        role="tabpanel"
        id={'feature-panel-' + feature.key}
        aria-labelledby={'feature-tab-' + feature.key}
        tabIndex={0}
      >
        <div className="real-feature-copy">
          <h3>{feature.title}</h3>
          <p>{feature.copy}</p>
          <ul className="real-feature-bullets">
            {feature.bullets.map((bullet) => (
              <li key={bullet}>
                <Check size={15} strokeWidth={2.3} aria-hidden="true" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
          <a href={'/screenshots/product-' + feature.key + '.webp'} target="_blank" rel="noopener noreferrer">
            Open full-size screenshot ↗
          </a>
        </div>
        <figure>
          <img
            src={'/screenshots/product-' + feature.key + '.webp'}
            alt={feature.alt}
            width="1080"
            height="1060"
            loading="lazy"
          />
          <figcaption>Actual v2.7.0 extension interface</figcaption>
        </figure>
      </div>
    </section>
  )
}
