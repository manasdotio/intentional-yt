import Link from 'next/link'
import { APP_CONFIG, getDodoCheckoutUrl } from '../config/constants'

const FREE_FEATURES = [
  'Zero-flash Home feed, Shorts shelves & recommendations blocking',
  'Channel & Keyword blocklists + Allowlist mode with starter packs',
  'Daily watch time limit, 5-minute warning & soft break reminders',
  'Custom scheduled blocking & 4-digit PIN Focus Lock with cooldown',
  '7-day trend chart & 100% on-device local privacy'
]

const PRO_FEATURES = [
  {
    title: 'Mindful Intent Gate & Across-Tab Sessions',
    desc: 'Break autopilot with a timed breathing pause, intention prompt, and optional site-wide session timer across every YouTube tab.'
  },
  {
    title: 'Study-Exempt Daily Timer',
    desc: 'Tag educational channels as Study so lectures and tutorials never count against or get blocked by your entertainment time cap.'
  },
  {
    title: 'One-Video Focus Lock + Mandatory Break',
    desc: 'Lock playback to one chosen video inside its original tab, followed by a forced 5-minute break before starting anything else.'
  },
  {
    title: 'Friction Phrase, Double Vault & Strict Locks',
    desc: 'Stop impulsive unlocks with typed commitment phrases, custom personal pledges, or irreversible cooldown sessions.'
  },
  {
    title: 'Pro Analytics, Busiest Hours & CSV/JSON Export',
    desc: 'Track Learning Share %, inspect 24-hour viewing patterns, prefill schedules from peak distraction hours, and export local history.'
  }
]

const dodoCheckoutUrl = getDodoCheckoutUrl()
const IS_LIVE_CHECKOUT = Boolean(dodoCheckoutUrl) && APP_CONFIG.dodoEnvironment === 'live_mode'

export default function ProPage() {
  return (
    <article
      className="pro-landing-page"
      style={{ maxWidth: '920px', margin: '0 auto', padding: '36px 16px 84px', boxSizing: 'border-box' }}
    >
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <Link href="/" className="btn btn-secondary">
          ← Back to Home
        </Link>
        <Link href="/tools" className="btn btn-secondary">
          Explore Free Focus Tools →
        </Link>
      </div>

      <header
        style={{
          padding: '28px 24px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-md)',
          marginBottom: '28px'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            borderRadius: 'var(--radius-pill)',
            background: 'var(--accent-blue-subtle)',
            color: 'var(--accent-blue)',
            fontSize: '12px',
            fontWeight: 600,
            marginBottom: '12px'
          }}
        >
          <span>7-Day Automatic Trial Included</span>
          <span aria-hidden="true">·</span>
          <span>100% Local Privacy</span>
        </div>

        <h1
          style={{
            fontSize: 'clamp(1.65rem, 4vw, 2.35rem)',
            lineHeight: 1.15,
            color: 'var(--text-primary)',
            margin: '0 0 10px'
          }}
        >
          Intentional YT Lifetime Pro — $14.99 Once
        </h1>
        <p style={{ fontSize: '1rem', lineHeight: 1.6, color: 'var(--text-secondary)', margin: '0 0 20px', maxWidth: '680px' }}>
          No subscriptions, no account creation, and zero cloud tracking. Every new install automatically starts with a full 7-day Pro trial on your device before falling back to Free Forever.
        </p>

        {IS_LIVE_CHECKOUT ? (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
              <a
                href={dodoCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                Get Lifetime License ($14.99) ↗
              </a>
              <a
                href={APP_CONFIG.chromeWebStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                Start Free 7-Day Trial in Extension
              </a>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '12px 0 0' }}>
              Checkout &amp; tax handling by Dodo Payments · Includes up to 5 browser/device activations with 30-day offline grace.
            </p>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
              <a
                href={APP_CONFIG.chromeWebStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                Start Free 7-Day Trial in Extension ↗
              </a>
              <span
                className="btn btn-secondary"
                aria-disabled="true"
                style={{ opacity: 0.72, cursor: 'default' }}
              >
                Lifetime Checkout ($14.99) · Opening Soon
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '12px 0 0', lineHeight: 1.5 }}>
              <strong>Pro checkout is not live yet.</strong> Every install already includes the full 7-day local Pro trial (no card required), and core distraction blockers remain free forever.
            </p>
          </>
        )}
      </header>

      <section
        aria-labelledby="pro-features-heading"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '16px',
          marginBottom: '28px'
        }}
      >
        <div
          style={{
            padding: '22px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface)',
            border: '1px solid var(--border)'
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', color: 'var(--text-muted)', marginBottom: '6px' }}>
            FREE FOREVER ($0)
          </div>
          <h2 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: '0 0 14px' }}>
            Complete Core Distraction Blocker
          </h2>
          <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '10px', color: 'var(--text-secondary)', fontSize: '0.94rem', lineHeight: 1.5 }}>
            {FREE_FEATURES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div
          style={{
            padding: '22px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface)',
            border: '1px solid var(--border-accent)',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', color: 'var(--accent-blue)', marginBottom: '6px' }}>
            LIFETIME PRO ($14.99 ONE-TIME)
          </div>
          <h2 id="pro-features-heading" style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: '0 0 14px' }}>
            Deep Study &amp; Strict Guardrails
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {PRO_FEATURES.map((feat) => (
              <div key={feat.title}>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem', marginBottom: '2px' }}>
                  ✓ {feat.title}
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.45 }}>
                  {feat.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="activate-steps-heading"
        style={{
          padding: '22px 24px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border)'
        }}
      >
        <h2 id="activate-steps-heading" style={{ fontSize: '1.1rem', color: 'var(--text-primary)', margin: '0 0 10px' }}>
          How to activate your license key
        </h2>
        <ol style={{ margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.93rem', lineHeight: 1.5 }}>
          <li>Install Intentional YT on Chrome, Edge, or Firefox (your 7-day Pro trial activates automatically).</li>
          <li>Open the extension popup and click the top <strong>Pro / Trial / Upgrade</strong> pill.</li>
          <li>Paste the license key from your Dodo Payments receipt or confirmation page and click <strong>Activate</strong> (verified via Dodo Payments with 30-day offline grace).</li>
        </ol>
      </section>
    </article>
  )
}
