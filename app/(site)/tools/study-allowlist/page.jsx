import Link from 'next/link'
import { pageMetadata, serializeJsonLd, SITE_URL } from '@/src/config/seo'
import StudyAllowlistTool from '@/src/components/StudyAllowlistTool'

export const metadata = pageMetadata({
  title: 'Study-Only YouTube Allowlist (90+ CS, STEM and University Channels)',
  description: 'Turn YouTube into a distraction-free library. Allowlist 90+ accredited university, programming, and mathematics channels while hiding everything else.',
  path: '/tools/study-allowlist',
  image: '/screenshots/og-tools-study-allowlist.png'
})

export default function StudyAllowlistPage() {
  const toolsSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Study-Only YouTube Channel Allowlist',
    url: `${SITE_URL}/tools/study-allowlist`,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires Chrome, Edge, Brave, or Firefox',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    },
    description: 'Free curated allowlist of 90+ verified educational creators covering computer science, mathematics, engineering, and university lectures.'
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${SITE_URL}/`
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Tools',
        item: `${SITE_URL}/tools`
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: 'Study Allowlist',
        item: `${SITE_URL}/tools/study-allowlist`
      }
    ]
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What happens when I enable Allowlist Mode in Intentional YT?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Allowlist mode reverses normal blocking rules. Instead of hiding specific creators, the extension checks every video card against your approved list. Videos from non-approved channels are either dimmed with 30% opacity or removed entirely, leaving only verified educational content visible.'
        }
      },
      {
        '@type': 'Question',
        name: 'Can I still search for documentation and university lectures?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Searching YouTube works normally, but search results are filtered so that only videos produced by channels in your allowlist appear on screen. Unrelated viral recommendations and clickbait are removed.'
        }
      },
      {
        '@type': 'Question',
        name: 'Can I add my university or school channel to this allowlist?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Open the extension popup, switch the Filter Mode to Allowlist, and add your department or professor YouTube handle to the text box. It will remain accessible alongside our curated channels.'
        }
      }
    ]
  }

  return (
    <div className="utility-shell utility-shell-narrow">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(toolsSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
      />

      <nav aria-label="Breadcrumb" className="utility-crumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/tools">Tools</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Study Allowlist</span>
      </nav>

      <header className="utility-header">
        <h1 className="utility-title">
          Study-Only YouTube Allowlist (90+ CS, STEM and University Channels)
        </h1>
        <p className="utility-lead">
          90+ vetted CS, math, and university channels for Study Allowlist Mode.
        </p>
      </header>

      <StudyAllowlistTool />

      <article className="utility-prose">
        <h2>Why allowlists work better than blocklists for deep study</h2>
        <p>
          Standard website blockers rely on blocklists: you identify 10 or 20 distracting channels and hide them. But YouTube adds tens of thousands of new creators every single week. When you need to study linear algebra or debug a memory leak, a blocklist leaves the door open to an infinite stream of novelty.
        </p>
        <p>
          An allowlist flips the equation. Instead of deciding what to ban, you declare the small set of educational creators you actually need. Every other channel on YouTube is automatically filtered out. Your home feed becomes a calm bulletin board of academic lectures and technical tutorials.
        </p>

        <h2>Configuring Dim versus Hide mode</h2>
        <p>
          Intentional YT offers two options for non-approved channels in Allowlist Mode:
        </p>
        <ul>
          <li>
            <strong>Dim Mode (Recommended for research):</strong> Reduces non-approved videos to 30% opacity. The titles and thumbnails become visual background noise, but you can still click them if a specific niche tutorial is truly necessary for your work.
          </li>
          <li>
            <strong>Hide Mode (Strict focus):</strong> Completely collapses non-approved video cards from the DOM. If a channel is not in your allowlist, it ceases to exist in your browser viewport.
          </li>
        </ul>

        <h2>Frequently asked questions</h2>
        <div className="faq-grid" style={{ marginTop: '14px' }}>
          <details className="faq-item">
            <summary className="faq-question">
              <span>Can I lock this study preset during exam week?</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <div className="faq-answer">
              <p>
                Yes. You can activate Focus Lock with a 4-digit numeric PIN and a cooldown timer. If you feel an impulse to disable your allowlist, the extension enforces a waiting period of up to 60 minutes before changes are permitted.
              </p>
            </div>
          </details>

          <details className="faq-item">
            <summary className="faq-question">
              <span>Will this prevent me from watching course playlists?</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <div className="faq-answer">
              <p>
                No. Educational video links and official university playlists (such as MIT OpenCourseWare or Harvard CS50) play with full resolution and speed controls.
              </p>
            </div>
          </details>
        </div>

        <div className="utility-panel-subtle" style={{ marginTop: '34px' }}>
          <h3 style={{ marginTop: 0 }}>Related Study Guides and Tools</h3>
          <ul style={{ marginBottom: 0 }}>
            <li>
              <Link href="/blog/whitelist-youtube-channels-allowlist-guide">
                How to set up a whitelist-only YouTube for studying and coding tutorials
              </Link>
            </li>
            <li>
              <Link href="/tools/screen-time-calculator">
                YouTube Screen Time and Wasted Hours Calculator
              </Link>
            </li>
            <li>
              <Link href="/tools">
                Browse all 7 curated focus packs in our Tools Library
              </Link>
            </li>
          </ul>
        </div>
      </article>
    </div>
  )
}
