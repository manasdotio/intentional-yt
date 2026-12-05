import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { serializeJsonLd, SITE_URL } from '@/src/config/seo'
import PresetPackTool from './PresetPackTool'

export default function PresetPackPage({
  packId,
  path,
  breadcrumbName,
  title,
  lead,
  sections,
  faqs,
  relatedLinks
}) {
  const fullUrl = `${SITE_URL}${path}`

  const toolsSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: title,
    url: fullUrl,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires Chrome, Edge, Brave, or Firefox',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    },
    description: lead
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Tools', item: `${SITE_URL}/tools` },
      { '@type': 'ListItem', position: 3, name: breadcrumbName, item: fullUrl }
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
    <div className="utility-shell utility-shell-narrow">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd([toolsSchema, breadcrumbSchema, faqSchema]) }}
      />

      <nav aria-label="Breadcrumb" className="utility-crumb">
        <Link href="/">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Home</span>
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/tools">Tools</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{breadcrumbName}</span>
      </nav>

      <header className="utility-header">
        <h1 className="utility-title">{title}</h1>
        <p className="utility-lead">{lead}</p>
      </header>

      <PresetPackTool packId={packId} />

      <article className="utility-prose">
        {sections.map(section => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </section>
        ))}

        <h2>Frequently asked questions</h2>
        <div className="faq-grid" style={{ marginTop: '14px' }}>
          {faqs.map(([q, a]) => (
            <details key={q} className="faq-item">
              <summary className="faq-question">
                <span>{q}</span>
                <svg className="faq-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <div className="faq-answer">
                <p>{a}</p>
              </div>
            </details>
          ))}
        </div>

        <div className="utility-panel-subtle" style={{ marginTop: '34px' }}>
          <h3 style={{ marginTop: 0 }}>Related Focus Guides &amp; Tools</h3>
          <ul style={{ marginBottom: 0 }}>
            {relatedLinks.map(link => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </article>
    </div>
  )
}
