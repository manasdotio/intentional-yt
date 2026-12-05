import Link from 'next/link'
import { pageMetadata, serializeJsonLd, SITE_URL } from '@/src/config/seo'
import ClickbaitKeywordsTool from '@/src/components/ClickbaitKeywordsTool'

export const metadata = pageMetadata({
  title: 'YouTube Clickbait and Ragebait Keyword Filter List (60+ Phrases)',
  description: 'Free filter list of 60+ clickbait, ragebait, and curiosity phrases. Block screaming ALL-CAPS titles and manufactured drama with zero tracking.',
  path: '/tools/youtube-clickbait-keywords',
  image: '/screenshots/og-tools-clickbait-keywords.png'
})

export default function YoutubeClickbaitKeywordsPage() {
  const toolsSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'YouTube Clickbait and Ragebait Keyword Filter List',
    url: `${SITE_URL}/tools/youtube-clickbait-keywords`,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires Chrome, Edge, Brave, or Firefox',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    },
    description: 'Free curated list of 60+ psychological curiosity keywords, screaming ALL-CAPS hooks, and false emergency phrases used in video titles.'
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
        name: 'Clickbait Keyword Filter',
        item: `${SITE_URL}/tools/youtube-clickbait-keywords`
      }
    ]
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How does YouTube keyword filtering work without breaking normal search?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Intentional YT performs case-insensitive substring checks against video card title elements inside your browser. If a video title contains a blacklisted phrase such as YOU WONT BELIEVE or GONE WRONG, only that individual card is hidden. Legitimate tutorials and normal videos remain visible.'
        }
      },
      {
        '@type': 'Question',
        name: 'Does this remove clickbait thumbnails as well?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. When combined with Intentional YT neutral thumbnail mode, sensationalist custom thumbnails are replaced with clean, unedited video frame grabs taken from the exact middle of the video stream. This eliminates exaggerated facial expressions and red arrows.'
        }
      },
      {
        '@type': 'Question',
        name: 'Can I customize the keywords in this list?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. You can copy the raw comma-separated list into the Intentional YT popup under Keyword Filters and add, edit, or remove any terms to fit your preferences.'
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
        <span aria-current="page">Clickbait Keywords</span>
      </nav>

      <header className="utility-header">
        <h1 className="utility-title">
          YouTube Clickbait and Ragebait Keyword Filter List (60+ Phrases)
        </h1>
        <p className="utility-lead">
          60+ clickbait and urgency triggers — test any title or copy the filter list.
        </p>
      </header>

      <ClickbaitKeywordsTool />

      <article className="utility-prose">
        <h2>The psychology of retention-engineered video titles</h2>
        <p>
          YouTube title algorithms reward high click-through rates. Creators test hundreds of headline variations to trigger subconscious dopamine and anxiety loops. The most common formulas rely on three psychological reflexes:
        </p>
        <ul>
          <li>
            <strong>Artificial scarcity and FOMO:</strong> Phrases like &quot;Watch before it&apos;s deleted&quot; or &quot;No one is talking about this&quot; make you feel like information is about to disappear.
          </li>
          <li>
            <strong>Catastrophic melodrama:</strong> Words like &quot;Ruined my life&quot;, &quot;Cops called&quot;, and &quot;Worst mistake&quot; exploit our innate survival reflex to investigate potential threats.
          </li>
          <li>
            <strong>Curiosity gaps:</strong> Phrases like &quot;You won&apos;t believe&quot; or &quot;Finally revealed&quot; leave an intentional information vacuum that your brain feels compelled to close.
          </li>
        </ul>

        <h2>Combining title keyword filters with neutral thumbnails</h2>
        <p>
          Filtering keywords removes roughly 70% of low-information content. To eliminate the remaining psychological triggers, Intentional YT pairs keyword blocking with neutral mid-video thumbnails.
        </p>
        <p>
          Instead of rendering hyper-saturated custom graphics with exaggerated screaming faces, the extension replaces the thumbnail image element with a raw video frame extracted from the middle of the playback buffer. This allows you to evaluate whether a video is worth watching based on its actual visual substance rather than marketing tricks.
        </p>

        <h2>Frequently asked questions</h2>
        <div className="faq-grid" style={{ marginTop: '14px' }}>
          <details className="faq-item">
            <summary className="faq-question">
              <span>Are keyword filters case sensitive?</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <div className="faq-answer">
              <p>
                No. Intentional YT normalizes all title text to lowercase before evaluating keyword matches. Entering &quot;gone wrong&quot; will filter &quot;GONE WRONG&quot;, &quot;Gone Wrong&quot;, and &quot;gOnE wRoNg&quot; equally.
              </p>
            </div>
          </details>

          <details className="faq-item">
            <summary className="faq-question">
              <span>Can I choose whether to hide or dim videos matching these words?</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <div className="faq-answer">
              <p>
                Yes. In the extension settings under Channel and Keyword Filters, you can toggle between hiding matched video cards entirely or dimming them with 30% opacity so you know something was filtered.
              </p>
            </div>
          </details>
        </div>

        <div className="utility-panel-subtle" style={{ marginTop: '34px' }}>
          <h3 style={{ marginTop: 0 }}>Related Guides and Tools</h3>
          <ul style={{ marginBottom: 0 }}>
            <li>
              <Link href="/blog/replace-clickbait-youtube-thumbnails-neutral-frames">
                How to replace clickbait YouTube thumbnails with neutral frames automatically
              </Link>
            </li>
            <li>
              <Link href="/tools/youtube-drama-blocklist">
                YouTube Drama and Brainrot Channel Blocklist (80+ Channels)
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
