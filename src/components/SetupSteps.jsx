import Link from 'next/link'
import { Download, SlidersHorizontal, Play, ShieldCheck, ArrowRight } from 'lucide-react'
import { APP_CONFIG } from '../config/constants'

const QUICK_PRESETS = [
  { href: '/tools/youtube-newspaper-mode', label: 'Newspaper Mode (15-Video Cap)' },
  { href: '/tools/study-allowlist', label: 'Study Allowlist (90+ Channels)' },
  { href: '/tools/youtube-drama-blocklist', label: 'Drama & Brainrot Blocklist' },
  { href: '/tools/screen-time-calculator', label: 'Screen-Time Calculator' }
]

export default function SetupSteps() {
  return (
    <section id="setup" className="setup-section" aria-labelledby="setup-title">
      <div className="section-head">
        <h2 id="setup-title" className="section-title">Set it up once. Adjust it whenever.</h2>
      </div>
      <ol className="setup-steps">
        <li>
          <Download size={25} aria-hidden="true" />
          <span>1</span>
          <h3>Add the extension</h3>
          <p>Install it from your browser&apos;s store, then open or reload YouTube.</p>
        </li>
        <li>
          <SlidersHorizontal size={25} aria-hidden="true" />
          <span>2</span>
          <h3>Choose what to hide</h3>
          <p>Open Intentional YT from your toolbar. Start with Shorts or a 1-click preset.</p>
        </li>
        <li>
          <Play size={25} aria-hidden="true" />
          <span>3</span>
          <h3>Watch with intention</h3>
          <p>Search for what you need. Adjust toggles or daily budgets anytime.</p>
        </li>
      </ol>

      <div className="setup-presets-bar">
        <span className="setup-presets-label">Quick 1-click setups &amp; tools:</span>
        <div className="setup-presets-links">
          {QUICK_PRESETS.map((item) => (
            <Link key={item.href} href={item.href} className="setup-preset-chip">
              <span>{item.label}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>

      <div className="local-proof">
        <ShieldCheck size={30} aria-hidden="true" />
        <div>
          <h3>100% local settings. Zero telemetry.</h3>
          <p>
            v{APP_CONFIG.version} · Available for Chrome, Edge, and Firefox in 26 languages. No account or analytics, ever.
          </p>
          <div>
            <Link href="/privacy">Read the privacy policy</Link>
            <a href="https://github.com/manasdotio/intentional-yt">Inspect source on GitHub</a>
            <Link href="/tools">Browse all focus packs</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
