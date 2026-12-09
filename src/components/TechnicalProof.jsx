import Link from 'next/link'
import { ArrowRight, Check, ExternalLink } from 'lucide-react'
import { APP_CONFIG, IS_LIVE_PRO_CHECKOUT } from '../config/constants'

const QUICK_PACKS = [
  { href: '/tools/youtube-newspaper-mode', label: 'Newspaper Mode (15-Video Cap)' },
  { href: '/tools/study-allowlist', label: 'Study Allowlist (90+ Channels)' },
  { href: '/tools/youtube-drama-blocklist', label: 'Drama & Brainrot Blocklist' },
  { href: '/tools/screen-time-calculator', label: 'Screen-Time Calculator' }
]

const FREE_ITEMS = [
  'Zero-flash Shorts, Home feed, Up Next & end-screen removal',
  '15-Video Cap with caught-up finish line',
  'Neutral clickbait thumbnails (hq2.jpg) & grayscale mode',
  'Unlimited channel & keyword blocklists / allowlists + Quick Block',
  'Daily playback budgets, break reminders & weekday schedules',
  'Focus Lock Shield (4-digit PIN, Friction Phrase & Strict mode)'
]

const PRO_ITEMS = [
  'Mindful Intent Gate (3–15s breathing pause + session check-in)',
  'One-Video Commitment Lock with mandatory 5-min cooldown',
  'Study Channel Exemptions & Learning Share score',
  '24-Hour Peak Viewing Hours heatmap & CSV/JSON export',
  'Currently unlocked free locally during Open Pro Preview (BETA)'
]

export default function TechnicalProof() {
  return (
    <section id="features" className="proof-section" aria-labelledby="proof-title">
      <div id="setup" style={{ scrollMarginTop: '92px' }} />
      <div className="section-head">
        <h2 id="proof-title" className="section-title">
          Zero-flash blocking. Verifiable privacy. Honest tiers.
        </h2>
        <p className="section-desc">
          Built with native browser APIs and zero external runtime dependencies. Inspect exactly what Intentional YT accesses and what stays free forever.
        </p>
      </div>

      <div className="proof-grid">
        <article className="proof-card">
          <h3>Zero-flash CSS &amp; minimal manifest permissions</h3>
          <p>
            Unlike blockers that wait for JavaScript to delete recommendations after they flash on screen, Intentional YT injects high-specificity CSS rules at <code>document_start</code> before YouTube paints.
          </p>

          <div className="manifest-ledger" aria-label="Extension manifest permissions summary">
            <div>
              <span className="manifest-key">permissions:</span>
              <span>[&quot;storage&quot;, &quot;alarms&quot;, &quot;contextMenus&quot;]</span>
            </div>
            <div>
              <span className="manifest-key">host_permissions:</span>
              <span>[&quot;*://www.youtube.com/*&quot;, &quot;*://m.youtube.com/*&quot;]</span>
            </div>
            <div>
              <span className="manifest-key">telemetry:</span>
              <span>0% — preferences stay in browser.storage.local</span>
            </div>
            <div>
              <span className="manifest-key">version:</span>
              <span>v{APP_CONFIG.version} · Chrome, Firefox &amp; Edge · 26 languages</span>
            </div>
          </div>

          <div className="proof-links">
            <Link href="/privacy">Read privacy policy</Link>
            <a href="https://github.com/manasdotio/intentional-yt" target="_blank" rel="noopener noreferrer">
              <span>Inspect source on GitHub</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
            <Link href="/tools">Explore Focus Tools</Link>
          </div>
        </article>

        <article className="proof-card is-tinted">
          <h3>{IS_LIVE_PRO_CHECKOUT ? 'Free Forever Core + Optional Pro' : 'Free Forever + Open Pro Preview (Beta)'}</h3>
          <p>
            {IS_LIVE_PRO_CHECKOUT
              ? 'Core blockers, filters, limits, and PIN locks remain free forever with no account. Optional Pro ($14.99 once) adds deep-focus\u00A0workflows.'
              : 'Core blocking, filters, daily budgets, and Focus Lock are free forever. Upcoming Pro tools are currently unlocked free inside the Beta build with zero license server\u00A0calls.'}
          </p>

          <div className="tier-split">
            <div className="tier-box">
              <h4>Free Forever (No account)</h4>
              <ul>
                {FREE_ITEMS.map((item) => (
                  <li key={item}>
                    <Check size={14} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="tier-box">
              <h4>Pro Preview (Beta)</h4>
              <ul>
                {PRO_ITEMS.map((item) => (
                  <li key={item}>
                    <Check size={14} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="proof-links">
            <Link href="/pro">Compare Free vs. Pro features</Link>
            <Link href="/blog/open-source-youtube-extensions-without-tracking">Privacy &amp; tracking audit</Link>
          </div>
        </article>
      </div>

      <div className="starter-packs-bar">
        <span className="starter-packs-label">1-Click Focus Starter Packs:</span>
        <div className="starter-packs-links">
          {QUICK_PACKS.map((item) => (
            <Link key={item.href} href={item.href} className="setup-preset-chip">
              <span>{item.label}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
