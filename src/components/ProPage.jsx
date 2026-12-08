import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, ExternalLink } from 'lucide-react'
import { APP_CONFIG, IS_LIVE_PRO_CHECKOUT, getDodoCheckoutUrl } from '../config/constants'

const FREE_FEATURES = [
  'Zero-flash Shorts, Home feed & recommendations blocking',
  'Channel & keyword filters + curated starter packs',
  'Daily watch limit, 5-min warning & break reminders',
  'Work-hours schedules & full Focus Lock (PIN, Phrase & Strict)',
  '7-day watch trend chart · 100% local privacy'
]

const PRO_FEATURES = [
  {
    title: 'Mindful Intent Gate & Tab Timer',
    desc: 'Breathing pause, goal prompt, and mid-session check-ins.'
  },
  {
    title: 'One-Video Commitment Lock',
    desc: 'Lock playback to one chosen video, plus a mandatory 5-minute break.'
  },
  {
    title: 'Study Mode Suite',
    desc: 'Tag Study channels, exempt them from limits, run Study-only schedules & Learning Share.'
  },
  {
    title: 'Deep Insights & Export',
    desc: 'Weekly & 30-day progress report, 24h peak hours heatmap & CSV/JSON export.'
  },
  {
    title: 'Calm YouTube Themes',
    desc: 'Warm Paper, Graphite, and Zen finishes across popup & YouTube.'
  }
]

const dodoCheckoutUrl = getDodoCheckoutUrl()
const IS_LIVE_CHECKOUT = IS_LIVE_PRO_CHECKOUT

export default function ProPage() {
  return (
    <article className="utility-shell utility-shell-narrow">
      <nav aria-label="Breadcrumb" className="utility-crumb">
        <Link href="/">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Home</span>
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/tools">Free Focus Tools</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{IS_LIVE_CHECKOUT ? 'Lifetime Pro' : 'Pro Preview'}</span>
      </nav>

      <header className="utility-panel-tinted" style={{ marginBottom: '20px' }}>
        <div className="utility-header" style={{ marginBottom: '18px' }}>
          <h1 className="utility-title">
            {IS_LIVE_CHECKOUT ? 'Lifetime Pro ($14.99 once)' : 'Open Pro Preview — Free in Beta'}
          </h1>
          <p className="utility-lead">
            {IS_LIVE_CHECKOUT
              ? 'Every install includes a 7-day local Pro trial. Core blockers stay free forever.'
              : 'All upcoming Pro tools are unlocked free while we test and gather feedback. Core blockers stay free forever.'}
          </p>
        </div>

        {IS_LIVE_CHECKOUT ? (
          <>
            <div className="utility-action-row" style={{ justifyContent: 'flex-start' }}>
              <a
                href={dodoCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ flex: '0 0 auto' }}
              >
                <span>Get Lifetime License ($14.99)</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a
                href={APP_CONFIG.chromeWebStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                style={{ flex: '0 0 auto' }}
              >
                Start 7-Day Free Trial
              </a>
            </div>
            <p className="utility-field-hint" style={{ marginTop: '10px' }}>
              Up to 5 device activations · 30-day offline grace · Handled via Dodo Payments.
            </p>
          </>
        ) : (
          <>
            <div className="utility-action-row" style={{ justifyContent: 'flex-start' }}>
              <a
                href={APP_CONFIG.chromeWebStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ flex: '0 0 auto' }}
              >
                <span>Install Extension (Pro Preview Included)</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a
                href={APP_CONFIG.feedbackFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                style={{ flex: '0 0 auto' }}
              >
                Share Beta Feedback ↗
              </a>
            </div>
            <p className="utility-field-hint" style={{ marginTop: '10px', color: 'var(--text-secondary)' }}>
              Unlocked automatically on install — no card, license key, or account required during beta.
            </p>
          </>
        )}
      </header>

      <div className="utility-quick-strip" aria-label="Plan summary">
        <div className="utility-quick-item">
          <span className="utility-quick-label">Core Plan</span>
          <span className="utility-quick-val">Free forever</span>
        </div>
        <div className="utility-quick-item">
          <span className="utility-quick-label">{IS_LIVE_CHECKOUT ? 'Pro Price' : 'Beta Access'}</span>
          <span className="utility-quick-val">{IS_LIVE_CHECKOUT ? '$14.99 once' : 'Free in Preview'}</span>
        </div>
        <div className="utility-quick-item">
          <span className="utility-quick-label">{IS_LIVE_CHECKOUT ? 'Free Trial' : 'Account Needed'}</span>
          <span className="utility-quick-val">{IS_LIVE_CHECKOUT ? '7 days local' : 'None'}</span>
        </div>
        <div className="utility-quick-item">
          <span className="utility-quick-label">Tracking</span>
          <span className="utility-quick-val">0% telemetry</span>
        </div>
      </div>

      <section aria-labelledby="pro-features-heading" className="utility-pro-grid">
        <div className="utility-pro-card">
          <div className="utility-tag" style={{ marginBottom: '12px' }}>Free Forever ($0)</div>
          <h2 style={{ fontSize: '1.15rem', margin: '0 0 16px' }}>Complete Core Distraction Blocker</h2>
          <ul className="utility-check-list">
            {FREE_FEATURES.map((item) => (
              <li key={item}>
                <Check size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="utility-pro-card is-featured">
          <div className="utility-tag utility-tag-sage" style={{ marginBottom: '12px' }}>
            {IS_LIVE_CHECKOUT ? 'Lifetime Pro ($14.99 once)' : 'Pro Preview (Free Beta)'}
          </div>
          <h2 id="pro-features-heading" style={{ fontSize: '1.15rem', margin: '0 0 16px' }}>
            Study Mode, Deep Insights &amp; Calm Themes
          </h2>
          <ul className="utility-check-list">
            {PRO_FEATURES.map((feat) => (
              <li key={feat.title}>
                <Check size={16} strokeWidth={2.2} aria-hidden="true" />
                <div>
                  <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '2px' }}>
                    {feat.title}
                  </strong>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{feat.desc}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="activate-steps-heading" className="utility-panel-subtle utility-prose" style={{ marginTop: 0, maxWidth: 'none' }}>
        <h2 id="activate-steps-heading" style={{ fontSize: '1.1rem', margin: '0 0 12px' }}>
          {IS_LIVE_CHECKOUT ? 'How to activate your license key' : 'How Open Pro Preview works'}
        </h2>
        {IS_LIVE_CHECKOUT ? (
          <ol style={{ marginBottom: 0 }}>
            <li>Install Intentional YT (your 7-day local Pro trial starts automatically).</li>
            <li>Open the popup and click the top <strong>Pro / Trial / Upgrade</strong> pill.</li>
            <li>Paste your Dodo Payments license key and click <strong>Activate</strong> (30-day offline grace).</li>
          </ol>
        ) : (
          <ol style={{ marginBottom: 0 }}>
            <li>Install or update Intentional YT — all upcoming Pro guardrails are unlocked automatically.</li>
            <li>Click the top <strong>BETA</strong> pill in the popup to jump straight into Intent Gate, 1-Video Lock, Study Mode, Deep Insights, or Calm Themes.</li>
            <li>Core blockers stay free forever, and no license key or network connection is needed during the beta preview.</li>
          </ol>
        )}
      </section>

      <div style={{ marginTop: '20px' }}>
        <Link href="/tools" className="utility-text-link">
          <span>Explore free focus packs &amp; calculators</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
