'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { BookOpen, HelpCircle, ShieldCheck, Sliders, Sparkles, Wrench } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { APP_CONFIG, IS_LIVE_PRO_CHECKOUT } from '../config/constants'
import { InstallButton, InstallOptions } from './InstallActions'

export default function Navbar() {
  const { theme, toggleTheme, mounted } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const menuButtonRef = useRef(null)
  const menuRef = useRef(null)

  const navItems = [
    { href: '/#demo', label: 'Demo', Icon: Sliders },
    { href: '/#features', label: 'How it works', Icon: ShieldCheck },
    { href: '/tools', label: 'Focus Tools', Icon: Wrench },
    { href: '/pro', label: IS_LIVE_PRO_CHECKOUT ? 'Pro' : 'Pro Beta', Icon: Sparkles },
    { href: '/blog', label: 'Guides', Icon: BookOpen },
    { href: '/#faq', label: 'FAQ', Icon: HelpCircle }
  ]

  const closeMenu = () => {
    setMobileMenuOpen(false)
    menuButtonRef.current?.focus()
  }

  useEffect(() => {
    if (!mobileMenuOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    menuRef.current?.querySelector('a')?.focus()

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false)
        menuButtonRef.current?.focus()
      }
      if (e.key === 'Tab') {
        const items = menuRef.current?.querySelectorAll('a[href], button:not([disabled])')
        if (!items?.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        } else if (!menuRef.current.contains(document.activeElement)) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    const desktop = window.matchMedia('(min-width: 781px)')
    const handleResize = () => {
      if (desktop.matches) setMobileMenuOpen(false)
    }
    desktop.addEventListener('change', handleResize)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      desktop.removeEventListener('change', handleResize)
    }
  }, [mobileMenuOpen])

  return (
    <header className="nav-wrap">
      <nav className="nav" aria-label="Primary">
        <Link
          href="/"
          className="brand"
          aria-label="Intentional YT Home"
          onClick={() => setMobileMenuOpen(false)}
        >
          <img
            src="/icons/icon.svg"
            alt=""
            className="brand-logo"
            width="26"
            height="26"
          />
          <span>{APP_CONFIG.shortName}</span>
        </Link>

        <div className="nav-links">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${item.href === '/#demo' ? 'nav-demo-item' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="nav-actions">
          <button
            type="button"
            className="theme-toggle-btn"
            id="theme-toggle"
            onClick={toggleTheme}
            aria-label="Toggle light/dark theme"
            title="Toggle theme"
            suppressHydrationWarning
          >
            {mounted && theme === 'dark' ? (
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>

          <InstallButton compact />

          <button
            type="button"
            ref={menuButtonRef}
            className={`nav-hamburger-btn ${mobileMenuOpen ? 'open' : ''}`}
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls={mobileMenuOpen ? 'mobile-navigation' : undefined}
          >
            <span className="hamburger-line line-1" />
            <span className="hamburger-line line-2" />
            <span className="hamburger-line line-3" />
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="mobile-nav-backdrop" onClick={closeMenu}>
          <div
            className="mobile-nav-drawer"
            id="mobile-navigation"
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
          >
            <div className="mobile-nav-heading">
              <span>Menu</span>
              <span>Esc to close</span>
            </div>

            <div className="mobile-nav-links">
              {navItems.map(({ href, label, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={`mobile-nav-link ${href === '/#demo' ? 'nav-demo-item' : ''}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              ))}
              <Link
                href="/privacy"
                className="mobile-nav-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                <ShieldCheck size={17} aria-hidden="true" />
                <span>Privacy Policy</span>
              </Link>
            </div>

            <div className="mobile-nav-divider" />

            <div className="mobile-nav-footer">
              <InstallOptions />
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
