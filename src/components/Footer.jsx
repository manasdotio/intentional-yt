'use client'

import React from 'react'
import Link from 'next/link'
import { APP_CONFIG, IS_LIVE_PRO_CHECKOUT } from '../config/constants'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const scrollToTop = () => {
    const reduced = typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <footer className="footer">
      <h2 className="sr-only">Footer navigation</h2>
      <div className="footer-top">
        <div>
          <div className="footer-brand-title">
            <img src="/icons/icon.svg" width="24" height="24" alt="" />
            <span>{APP_CONFIG.shortName}</span>
            <span className="brand-badge">{APP_CONFIG.versionShort}</span>
          </div>
          <p className="footer-brand-desc">
            A local browser extension for using YouTube deliberately—without Shorts, infinite feeds, or tracking.
          </p>
        </div>

        <div>
          <h3 className="footer-col-title">Product</h3>
          <ul className="footer-nav-list">
            <li className="footer-demo-item"><Link href="/#demo" className="footer-nav-link">Demo</Link></li>
            <li><Link href="/#features" className="footer-nav-link">How it works</Link></li>
            <li><Link href="/tools" className="footer-nav-link">Focus Tools</Link></li>
            <li><Link href="/pro" className="footer-nav-link">{IS_LIVE_PRO_CHECKOUT ? 'Lifetime Pro ($14.99)' : 'Pro Beta (Free)'}</Link></li>
            <li><Link href="/blog" className="footer-nav-link">Guides &amp; Comparisons</Link></li>
            <li><Link href="/#faq" className="footer-nav-link">FAQ</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="footer-col-title">Browsers</h3>
          <ul className="footer-nav-list">
            <li>
              <a href={APP_CONFIG.chromeWebStoreUrl} target="_blank" rel="noopener noreferrer" className="footer-nav-link">
                <img src="/icons/chrome.svg" width="14" height="14" alt="" />
                <span>Chrome Web Store&nbsp;↗</span>
              </a>
            </li>
            <li>
              <a href={APP_CONFIG.edgeAddonUrl} target="_blank" rel="noopener noreferrer" className="footer-nav-link">
                <img src="/icons/edge.svg" width="14" height="14" alt="" />
                <span>Edge Add-ons&nbsp;↗</span>
              </a>
            </li>
            <li>
              <a href={APP_CONFIG.firefoxAddonUrl} target="_blank" rel="noopener noreferrer" className="footer-nav-link">
                <img src="/icons/firefox.svg" width="14" height="14" alt="" />
                <span>Firefox Add-ons&nbsp;↗</span>
              </a>
            </li>
          </ul>

          <h3 className="footer-col-title footer-col-title-spaced">Use Cases</h3>
          <ul className="footer-nav-list">
            <li><Link href="/for/students" className="footer-nav-link">For Students</Link></li>
            <li><Link href="/for/developers" className="footer-nav-link">For Developers</Link></li>
            <li><Link href="/for/parents" className="footer-nav-link">For Parents</Link></li>
            <li><Link href="/for/adhd" className="footer-nav-link">For ADHD Focus</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="footer-col-title">Trust &amp; Source</h3>
          <ul className="footer-nav-list">
            <li><Link href="/privacy" className="footer-nav-link">Privacy Policy</Link></li>
            <li>
              <a
                href="https://github.com/manasdotio/intentional-yt"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-nav-link"
              >
                Source on GitHub&nbsp;↗
              </a>
            </li>
            <li><Link href="/changelog" className="footer-nav-link">Changelog</Link></li>
            <li>
              <a
                href={APP_CONFIG.feedbackFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-nav-link footer-nav-link-accent"
              >
                Feedback &amp; Issue Form&nbsp;↗
              </a>
            </li>
            <li><Link href="/uninstall" className="footer-nav-link">Uninstall Feedback</Link></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {currentYear} {APP_CONFIG.shortName} · Zero telemetry · 26 languages</span>
        <button
          type="button"
          className="footer-back-top"
          onClick={scrollToTop}
          aria-label="Scroll back to top"
        >
          <span>Back to top</span>
          <span aria-hidden="true">↑</span>
        </button>
      </div>
    </footer>
  )
}
