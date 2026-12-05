import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, ExternalLink } from 'lucide-react'
import { APP_CONFIG } from '../config/constants'
import { serializeJsonLd, SITE_URL } from '../config/seo'
import { CURATED_PACKS } from '../data/curatedPacks'

export default function PersonaLandingPage({
  path,
  breadcrumbName,
  title,
  lead,
  recommendedPackId,
  highlights,
  honestNote,
  faqs,
  relatedLinks
}) {
  const fullUrl = `${SITE_URL}${path}`
  const pack = CURATED_PACKS.find((p) => p.id === recommendedPackId) || CURATED_PACKS[0]

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: breadcrumbName, item: fullUrl }
    ]
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a }
    }))
  }

  return (
    <article className="utility-shell utility-shell-narrow">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd([breadcrumbSchema, faqSchema]) }}
      />

      <nav aria-label="Breadcrumb" className="utility-crumb">
        <Link href="/">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Home</span>
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{breadcrumbName}</span>
      </nav>

      <header className="utility-panel-tinted" style={{ marginBottom: '22px' }}>
        <div className="utility-header" style={{ marginBottom: '18px' }}>
          <h1 className="utility-title">{title}</h1>
          <p className="utility-lead">{lead}</p>
        </div>
        <div className="utility-action-row" style={{ justifyContent: 'flex-start' }}>
          <a
            href={APP_CONFIG.chromeWebStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ flex: '0 0 auto' }}
          >
            <span>Add Intentional YT Free</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
          <Link href={pack.setupUrl} className="btn btn-secondary" style={{ flex: '0 0 auto' }}>
            <span>1-Click Setup: {pack.name.split(' (')[0]}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section aria-labelledby="persona-setup-heading" style={{ marginBottom: '24px' }}>
        <h2 id="persona-setup-heading" style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 14px' }}>
          Recommended configuration
        </h2>
        <div className="utility-metrics-grid" style={{ gap: '14px' }}>
          {highlights.map((item) => (
            <div key={item.title} className="utility-panel" style={{ padding: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <Check size={16} strokeWidth={2.3} style={{ color: 'var(--story-ink)', flexShrink: 0 }} aria-hidden="true" />
                <strong style={{ fontSize: '15px', color: 'var(--text-primary)' }}>{item.title}</strong>
              </div>
              <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {honestNote && (
        <section className="utility-panel-subtle" style={{ marginBottom: '28px' }}>
          <strong style={{ display: 'block', fontSize: '14px', marginBottom: '4px', color: 'var(--text-primary)' }}>
            Honest limits to know
          </strong>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            {honestNote}
          </p>
        </section>
      )}

      <section aria-labelledby="persona-faq-heading" style={{ marginBottom: '28px' }}>
        <h2 id="persona-faq-heading" style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 14px' }}>
          Common questions
        </h2>
        <div className="faq-grid">
          {faqs.map(([q, a]) => (
            <details className="faq-item" key={q}>
              <summary className="faq-question">
                <span>{q}</span>
                <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <div className="faq-answer"><p>{a}</p></div>
            </details>
          ))}
        </div>
      </section>

      {relatedLinks?.length > 0 && (
        <aside className="utility-panel">
          <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 10px' }}>Next steps</h2>
          <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {relatedLinks.map((item) => (
              <li key={item.href} style={{ fontSize: '14px' }}>
                <Link href={item.href} style={{ color: 'var(--accent-blue)' }}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </article>
  )
}
