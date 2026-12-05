import Link from 'next/link'
import { pageMetadata, serializeJsonLd, SITE_URL } from '@/src/config/seo'
import DramaBlocklistTool from '@/src/components/DramaBlocklistTool'

export const metadata = pageMetadata({
  title: 'YouTube Drama and Brainrot Channel Blocklist (80+ Channels)',
  description: 'Curated blocklist of 80 commentary channels, influencer feuds, reaction streamers, and content mills. Filter them in search and feeds with zero tracking.',
  path: '/tools/youtube-drama-blocklist',
  image: '/screenshots/og-tools-drama-blocklist.png'
})

export default function YoutubeDramaBlocklistPage() {
  const toolsSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'YouTube Drama and Brainrot Channel Blocklist',
    url: `${SITE_URL}/tools/youtube-drama-blocklist`,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires Chrome, Edge, Brave, or Firefox',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    },
    description: 'Free curated list of 80+ YouTube channels known for drama commentary, reaction clips, and low-effort retention algorithms.'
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
        name: 'Drama Channel Blocklist',
        item: `${SITE_URL}/tools/youtube-drama-blocklist`
      }
    ]
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Why does YouTube still show blocked channels in search results?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'YouTube native Don’t recommend channel button only impacts recommendations on the home feed and watch page sidebar. It does not exist in search results, trending feeds, or signed-out guest mode. A local extension like Intentional YT evaluates channel handles inside the DOM and removes matching cards before they render.'
        }
      },
      {
        '@type': 'Question',
        name: 'Can I block these YouTube channels without signing in to a Google account?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Intentional YT stores your channel blocklist inside your browser local storage using the chrome.storage API. It intercepts elements locally, meaning your blocklist functions identically in incognito windows and signed-out sessions.'
        }
      },
      {
        '@type': 'Question',
        name: 'How do I add my own channels to this blocklist?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Open the Intentional YT popup from your browser toolbar, expand the Channel Filters section, and type or paste any YouTube handle starting with an @ symbol. Changes take effect on your next page interaction without reloading.'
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
        <span aria-current="page">Drama Blocklist</span>
      </nav>

      <header className="utility-header">
        <h1 className="utility-title">
          YouTube Drama and Brainrot Channel Blocklist (80+ Channels)
        </h1>
        <p className="utility-lead">
          80+ commentary, feud, and reaction handles ready to copy or 1-click import.
        </p>
      </header>

      <DramaBlocklistTool />

      <article className="utility-prose">
        <h2>Why YouTube recommendation filters fail in search results</h2>
        <p>
          YouTube provides a native option called &quot;Don&apos;t recommend channel&quot; in the three-dot menu next to video titles. While helpful for basic recommendations, this button does not work when you search for a topic. If you type &quot;productivity&quot;, &quot;gaming&quot;, or &quot;tech review&quot;, the search engine retrieves results based on view velocity and keyword tags regardless of whether you previously hid the creator.
        </p>
        <p>
          Worse, if you browse YouTube while signed out or inside a private browser session, YouTube offers zero channel suppression features. The recommendation algorithm defaults to broad viral trends, which frequently prioritize celebrity gossip, manufactured creator conflicts, and loud reaction streams.
        </p>

        <h2>How local DOM matching works</h2>
        <p>
          Intentional YT solves this by filtering channels directly inside your browser DOM. When a page finishes loading or requests additional videos, the content script checks video author links against your locally stored blocklist.
        </p>
        <p>
          If a video author matches any handle in your list, the extension applies high-specificity styles to collapse the entire card before it catches your attention. This prevents the visual flash common in scripts that wait for delayed network responses.
        </p>

        <h2>Frequently asked questions</h2>
        <div className="faq-grid" style={{ marginTop: '14px' }}>
          <details className="faq-item">
            <summary className="faq-question">
              <span>Can I block these YouTube channels without signing in to a Google account?</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <div className="faq-answer">
              <p>
                Yes. All filtering runs locally on your computer inside chrome.storage.local. You do not need to sign in to Google, sync browsing profiles, or share personal information.
              </p>
            </div>
          </details>

          <details className="faq-item">
            <summary className="faq-question">
              <span>Does blocking a channel slow down my computer?</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <div className="faq-answer">
              <p>
                No. Intentional YT does not run heavyweight background scripts or remote API checks. Matching 80 handles in browser memory takes less than 2 milliseconds per page scan.
              </p>
            </div>
          </details>

          <details className="faq-item">
            <summary className="faq-question">
              <span>How do I import this list into Intentional YT?</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <div className="faq-answer">
              <p>
                Click the &quot;1-Click Extension Setup&quot; button above. It opens our setup decoder page with the preset pre-loaded. Click &quot;Copy Setup Code&quot; and paste it under Options &gt; Import in the extension.
              </p>
            </div>
          </details>
        </div>

        <div className="utility-panel-subtle" style={{ marginTop: '34px' }}>
          <h3 style={{ marginTop: 0 }}>Related Focus Guides and Tools</h3>
          <ul style={{ marginBottom: 0 }}>
            <li>
              <Link href="/blog/block-youtube-channels-from-search-results">
                How to block specific YouTube channels from search results
              </Link>
            </li>
            <li>
              <Link href="/tools/youtube-clickbait-keywords">
                YouTube Clickbait and Ragebait Keyword Filter List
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
