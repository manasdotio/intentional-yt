import Link from 'next/link'
import { pageMetadata, serializeJsonLd, SITE_URL } from '@/src/config/seo'
import ScreenTimeCalculatorTool from '@/src/components/ScreenTimeCalculatorTool'

export const metadata = pageMetadata({
  title: 'YouTube Screen Time and Wasted Hours Calculator',
  description: 'Calculate how many hours and dollars algorithmic YouTube recommendations cost you each year. Free interactive focus audit and recovery calculator.',
  path: '/tools/screen-time-calculator',
  image: '/screenshots/og-tools-screentime-calculator.png'
})

export default function ScreenTimeCalculatorPage() {
  const toolsSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'YouTube Screen Time and Focus Recovery Calculator',
    url: `${SITE_URL}/tools/screen-time-calculator`,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires Chrome, Edge, Brave, or Firefox',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    },
    description: 'Free interactive tool to calculate annual time lost to YouTube recommendations, economic opportunity cost, and hours recovered with daily watch limits.'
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
        name: 'Screen Time Calculator',
        item: `${SITE_URL}/tools/screen-time-calculator`
      }
    ]
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How does YouTube daily limit tracking work without an account?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Intentional YT monitors HTML5 video playback state directly inside your browser tab. When a video is actively playing, a lightweight local timer accumulates elapsed seconds in chrome.storage.local. Once your daily budget expires, the player pauses and displays a calm cooldown screen.'
        }
      },
      {
        '@type': 'Question',
        name: 'Does pausing a video count against my daily limit?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No. The timer only ticks when the video is unpaused and actively playing audio or video frames. Pausing to take notes or leaving a tab open in the background does not consume your daily allowance.'
        }
      },
      {
        '@type': 'Question',
        name: 'Can I prevent myself from simply increasing my limit when time runs out?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Intentional YT includes a Focus Lock feature. You can protect your settings with a 4-digit PIN code and enforce a mandatory cooldown timer of up to 60 minutes before any limit adjustments are accepted.'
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
        <span aria-current="page">Screen Time Calculator</span>
      </nav>

      <header className="utility-header">
        <h1 className="utility-title">
          YouTube Screen Time and Wasted Hours Calculator
        </h1>
        <p className="utility-lead">
          Estimate annual YouTube hours lost to autoplay and download a quick summary card.
        </p>
      </header>

      <ScreenTimeCalculatorTool />

      <article className="utility-prose">
        <h2>The hidden compounding cost of autoplay and infinite scroll</h2>
        <p>
          According to YouTube published engineering papers, more than 70% of total platform watch time is driven directly by algorithmic recommendations. The recommendation engine is designed to optimize for session duration rather than user satisfaction.
        </p>
        <p>
          Spending 90 minutes each day on YouTube does not feel like an addiction in the moment. But over the course of a single calendar year, 90 minutes per day totals <strong>547 hours</strong>. If two-thirds of that watch time comes from algorithmic sidebar clicks and Shorts autoplay loops, you lose over <strong>350 hours of conscious attention every year</strong>. That represents two full work months or 70 read books.
        </p>

        <h2>How to implement Newspaper Mode</h2>
        <p>
          You do not need to quit YouTube completely to regain your focus. Intentional YT offers Newspaper Mode, which caps your home feed to 15 deliberate videos and eliminates infinite scroll.
        </p>
        <p>
          Just like a print newspaper with a physical back page, your feed comes to an end. Once you review the top 15 videos, there is nothing left to scroll. Pairing this with a 25-minute daily playback timer restores YouTube as an intentional research utility.
        </p>

        <h2>Frequently asked questions</h2>
        <div className="faq-grid" style={{ marginTop: '14px' }}>
          <details className="faq-item">
            <summary className="faq-question">
              <span>Does Intentional YT track my personal viewing history?</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <div className="faq-answer">
              <p>
                No. Intentional YT has zero remote servers, zero analytics packages, and zero telemetry. All timer counts remain stored exclusively in your local browser profile.
              </p>
            </div>
          </details>

          <details className="faq-item">
            <summary className="faq-question">
              <span>What happens when the daily watch limit is reached?</span>
              <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <div className="faq-answer">
              <p>
                When your timer expires, the video player pauses and a clean, unobtrusive overlay informs you that your daily limit has finished. You can close the tab and return to deep work.
              </p>
            </div>
          </details>
        </div>

        <div className="utility-panel-subtle" style={{ marginTop: '34px' }}>
          <h3 style={{ marginTop: 0 }}>Related Focus Guides and Tools</h3>
          <ul style={{ marginBottom: 0 }}>
            <li>
              <Link href="/blog/limit-youtube-home-feed-to-15-videos">
                How to disable YouTube infinite scroll and limit your home feed to 15 videos
              </Link>
            </li>
            <li>
              <Link href="/blog/set-youtube-daily-time-limit">
                How to set a strict daily YouTube watch limit on desktop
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
