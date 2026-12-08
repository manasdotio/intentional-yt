import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, RefreshCw } from 'lucide-react'
import { pageMetadata, serializeJsonLd, SITE_URL } from '@/src/config/seo'
import { APP_CONFIG } from '@/src/config/constants'

export const metadata = pageMetadata({
  title: 'YouTube Layout & Extension Changelog',
  description: 'Track Intentional YT desktop releases and YouTube DOM layout changes affecting Shorts shelves, home feeds, and search filters.',
  path: '/changelog'
})

const LAYOUT_LOG = [
  {
    date: 'Dec 2026',
    surface: 'YouTube Watch Page Sidebar & Shorts Shelves',
    impact: (
      <>
        Inline Shorts carousels (<code>ytd-reel-shelf-renderer</code> and <code>grid-shelf-view-model</code>) appear inside Search results and beside watch players.
      </>
    ),
    status: 'Blocked at document_start in v2.7.0'
  },
  {
    date: 'Nov 2026',
    surface: 'Homepage Infinite Continuation Grid',
    impact: 'Desktop YouTube home feeds auto-load endless rows of recommended videos and Mix shelves beyond row 3.',
    status: 'Hard-capped at 15 videos in v2.6.0+'
  },
  {
    date: 'Oct 2026',
    surface: 'Search Result Recommendation Inserts',
    impact: '"People also watched", "For you", and "Previously watched" shelves interrupt literal query matches.',
    status: 'Filtered via Hide Irrelevant Search Shelves'
  },
  {
    date: 'Oct 2026',
    surface: 'Custom Clickbait Thumbnails & Title Casing',
    impact: 'High-contrast clickbait thumbnails and ALL-CAPS urgency titles pull attention before deliberate choice.',
    status: 'Neutral midpoint frames + sentence-case option'
  }
]

const RELEASES = [
  {
    version: 'v2.7.0',
    date: 'December 2026',
    tag: 'Current Release',
    summary: 'Popup redesign for instant navigation, 1-click Schedule Profiles, storage & RAM optimizations, plus Open Pro Preview unlocking Mindful Intent Gate and Study Mode tools free in beta.',
    changes: [
      'Added 1-click Schedule Profiles (Deep Work, Evening Wind-Down, Night Lockdown)',
      'Optimized local storage writes, background RAM, and card scanning performance',
      'Unlocked upcoming Pro tools free in Open Pro Preview (Mindful Intent Gate, 1-Video Lock, Study Mode Suite, Deep Insights & Calm Themes)',
      'Separated Simple vs. Advanced controls and upgraded local Watch Stats'
    ]
  },
  {
    version: 'v2.6.0',
    date: 'November 2026',
    tag: 'Allowlist & Cap',
    summary: 'Introduced Allowlist Mode and the 15-video Newspaper Mode homepage cap.',
    changes: [
      'Launched Channel Allowlist Mode with dim or full-hide behavior',
      'Added 15-video homepage limit with "You’re all caught up" finish marker',
      'Added neutral video-frame thumbnail replacement preserving timestamps'
    ]
  },
  {
    version: 'v2.4.5',
    date: 'October 2026',
    tag: 'Focus Lock',
    summary: 'Hardened CSS selectors against YouTube DOM updates and stabilized Focus Lock timers.',
    changes: [
      'Refined Focus Lock cooldown timers and 4-digit PIN verification',
      'Improved Scheduled Blocking overrides and break reminder previews',
      'Aligned Manifest V3 packaging across Chrome, Edge, and Firefox Add-ons'
    ]
  }
]

export default function ChangelogPage() {
  const fullUrl = `${SITE_URL}/changelog`

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Changelog', item: fullUrl }
    ]
  }

  return (
    <article className="utility-shell utility-shell-narrow">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />

      <nav aria-label="Breadcrumb" className="utility-crumb">
        <Link href="/">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Home</span>
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Changelog</span>
      </nav>

      <header className="utility-header">
        <h1 className="utility-title">YouTube Layout &amp; Extension Changelog</h1>
        <p className="utility-lead">
          Version updates for Intentional YT ({APP_CONFIG.versionShort}) and desktop YouTube selector notes.
        </p>
      </header>

      <section aria-labelledby="layout-log-heading" style={{ marginBottom: '36px' }}>
        <div className="utility-toolbar" style={{ marginBottom: '12px' }}>
          <h2 id="layout-log-heading" style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>
            YouTube Desktop Surface Tracker
          </h2>
          <Link href="/blog/youtube-recommendation-and-shorts-surfaces-audit" className="utility-text-link">
            <span>Read full 14-surface audit</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className="blog-table-container" style={{ margin: '12px 0 0' }}>
          <table className="comp-table">
            <thead>
              <tr>
                <th>Checked</th>
                <th>YouTube Surface</th>
                <th>Behavior Tracked</th>
                <th>Intentional YT Status</th>
              </tr>
            </thead>
            <tbody>
              {LAYOUT_LOG.map((row) => (
                <tr key={row.surface}>
                  <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{row.date}</td>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.surface}</td>
                  <td>{row.impact}</td>
                  <td style={{ color: 'var(--story-ink)', fontWeight: 600 }}>{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="releases-heading">
        <h2 id="releases-heading" style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 16px' }}>
          Extension Release History
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {RELEASES.map((rel) => (
            <div key={rel.version} className="utility-panel" style={{ padding: '22px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <strong style={{ fontSize: '18px', color: 'var(--text-primary)' }}>{rel.version}</strong>
                <span className="utility-tag utility-tag-sage">{rel.tag}</span>
                <span style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginLeft: 'auto' }}>{rel.date}</span>
              </div>
              <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.55 }}>
                {rel.summary}
              </p>
              <ul className="utility-check-list">
                {rel.changes.map((item) => (
                  <li key={item}>
                    <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="utility-panel-tinted utility-action-bar" style={{ marginTop: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <RefreshCw size={20} aria-hidden="true" style={{ color: 'var(--story-ink)', flexShrink: 0 }} />
          <div>
            <strong style={{ display: 'block', fontSize: '14.5px' }}>Spotted a broken YouTube selector?</strong>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Report which page element slipped through so we can patch CSS selectors quickly.
            </span>
          </div>
        </div>
        <a
          href={APP_CONFIG.feedbackFormUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
          style={{ flex: '0 0 auto' }}
        >
          Report a Layout Change ↗
        </a>
      </div>
    </article>
  )
}
