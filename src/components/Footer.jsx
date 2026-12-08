'use client'

import React from 'react'
import Link from 'next/link'
import { APP_CONFIG, IS_LIVE_PRO_CHECKOUT } from '../config/constants'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const scrollToTop = (e) => {
    e.preventDefault()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="footer">
      <div className="footer-top">
        {/* Brand / About Column */}
        <div className="footer-brand-col">
          <div className="footer-brand-title">
            <img src="/icons/icon.svg" width="24" height="24" alt="Intentional YT Logo" />
            <span>{APP_CONFIG.shortName}</span>
            <span className="brand-badge" style={{ fontSize: '11px', padding: '1px 6px' }}>{APP_CONFIG.versionShort}</span>
          </div>
          <p className="footer-brand-desc">
            A browser extension for watching YouTube without losing your afternoon.
          </p>
        </div>

        {/* Product & Features Column */}
        <div>
          <h4 className="footer-col-title">Navigation</h4>
          <ul className="footer-nav-list">
            <li><Link href="/#demo" className="footer-nav-link">Interactive Demo</Link></li>
            <li><Link href="/#features" className="footer-nav-link">Core Features</Link></li>
            <li><Link href="/tools" className="footer-nav-link">Free Curated Blocklists</Link></li>
            <li><Link href="/pro" className="footer-nav-link">{IS_LIVE_PRO_CHECKOUT ? 'Lifetime Pro ($14.99)' : 'Pro Preview (Free Beta)'}</Link></li>
            <li><Link href="/blog/intentional-yt-vs-unhook-vs-untrap" className="footer-nav-link">Compare extensions</Link></li>
            <li><Link href="/#setup" className="footer-nav-link">How to set it up</Link></li>
            <li><Link href="/#faq" className="footer-nav-link">FAQ</Link></li>
            <li><Link href="/blog" className="footer-nav-link">Blog &amp; Articles</Link></li>
            <li><Link href="/changelog" className="footer-nav-link">Changelog</Link></li>
          </ul>
        </div>

        {/* Installation & Stores */}
        <div>
          <h4 className="footer-col-title">Installation</h4>
          <ul className="footer-nav-list">
            <li>
              <a href={APP_CONFIG.chromeWebStoreUrl} target="_blank" rel="noopener noreferrer" className="footer-nav-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <img src="/icons/chrome.svg" width="14" height="14" alt="Chrome" />
                <span>Chrome Web Store ↗</span>
              </a>
            </li>
            <li>
              <a href={APP_CONFIG.edgeAddonUrl} target="_blank" rel="noopener noreferrer" className="footer-nav-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <img src="/icons/edge.svg" width="14" height="14" alt="Edge" />
                <span>Edge Add-ons ↗</span>
              </a>
            </li>
            <li>
              <a href={APP_CONFIG.firefoxAddonUrl} target="_blank" rel="noopener noreferrer" className="footer-nav-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <img src="/icons/firefox.svg" width="14" height="14" alt="Firefox" />
                <span>Firefox Add-on Store ↗</span>
              </a>
            </li>
          </ul>
          <h4 className="footer-col-title" style={{ marginTop: '20px' }}>Use Cases</h4>
          <ul className="footer-nav-list">
            <li><Link href="/for/students" className="footer-nav-link">For Students</Link></li>
            <li><Link href="/for/developers" className="footer-nav-link">For Developers</Link></li>
            <li><Link href="/for/parents" className="footer-nav-link">For Parents</Link></li>
            <li><Link href="/for/adhd" className="footer-nav-link">For ADHD Focus</Link></li>
          </ul>
        </div>

        {/* Resources */}
        <div>
          <h4 className="footer-col-title">Resources</h4>
          <ul className="footer-nav-list">
            <li><Link href="/privacy" className="footer-nav-link">Privacy Policy</Link></li>
            <li><a href={APP_CONFIG.feedbackFormUrl} target="_blank" rel="noopener noreferrer" className="footer-nav-link">Report an Issue ↗</a></li>
            <li><a href={APP_CONFIG.feedbackFormUrl} target="_blank" rel="noopener noreferrer" className="footer-nav-link" style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>Share Feedback &amp; Ideas ↗</a></li>
            <li><Link href="/uninstall" className="footer-nav-link">Uninstall Feedback</Link></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div>
          <span>© {currentYear} {APP_CONFIG.shortName || APP_CONFIG.name}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <a href="#" className="footer-back-top" onClick={scrollToTop} aria-label="Scroll back to top">
            <span>Back to top</span>
            <span>↑</span>
          </a>
        </div>
      </div>
    </footer>
  )
}
