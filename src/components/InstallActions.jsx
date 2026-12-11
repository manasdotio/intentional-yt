'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, Share2 } from 'lucide-react'
import { APP_CONFIG } from '../config/constants'

export const STORES = [
  { id: 'chrome', name: 'Chrome', url: APP_CONFIG.chromeWebStoreUrl },
  { id: 'firefox', name: 'Firefox', url: APP_CONFIG.firefoxAddonUrl },
  { id: 'edge', name: 'Edge', url: APP_CONFIG.edgeAddonUrl },
]

export function useInstallTarget() {
  const [target, setTarget] = useState(null)
  useEffect(() => {
    const ua = navigator.userAgent || ''
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    if (mobile) {
      setTarget({ id: 'mobile' })
      return
    }
    const id = /Edg\//.test(ua)
      ? 'edge'
      : /Firefox\//.test(ua)
        ? 'firefox'
        : /Chrome\//.test(ua) && !/OPR\//.test(ua)
          ? 'chrome'
          : null
    setTarget(STORES.find((store) => store.id === id) || null)
  }, [])
  return target
}

export function CopyDesktopLinkButton({ variant = 'secondary' }) {
  const [copied, setCopied] = useState(false)

  const handleCopyOrShare = async () => {
    const shareUrl = APP_CONFIG.liveWebsiteUrl
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
      } else if (navigator.share) {
        await navigator.share({
          title: APP_CONFIG.shortName,
          text: 'Open Intentional YT on your desktop browser to install the extension.',
          url: shareUrl
        })
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 3200)
    } catch {
      try {
        if (navigator.share) {
          await navigator.share({ title: APP_CONFIG.shortName, url: shareUrl })
          setCopied(true)
          window.setTimeout(() => setCopied(false), 3200)
        }
      } catch {
        // Ignore cancelled share sheets
      }
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopyOrShare}
      className={`btn ${variant === 'primary' ? 'btn-primary' : 'btn-secondary'}`}
      data-copy-desktop-link
    >
      {copied ? (
        <>
          <Check size={16} aria-hidden="true" />
          <span>Desktop link copied</span>
        </>
      ) : (
        <>
          <Copy size={16} aria-hidden="true" />
          <span>Copy desktop link</span>
        </>
      )}
    </button>
  )
}

export function InstallButton({ compact = false, primary = false }) {
  const target = useInstallTarget()
  const mobile = target?.id === 'mobile'

  if (mobile && !compact) {
    if (!primary) return null
    return (
      <a
        href="#features"
        className="btn btn-secondary hero-workbench-link is-features-link"
        data-install-action="true"
        data-install-primary="true"
        aria-label="See how Intentional YT works"
      >
        <span>How it works</span>
        <span aria-hidden="true">↓</span>
      </a>
    )
  }

  const label = target?.url
    ? `Add to ${target.name}`
    : mobile
      ? 'Desktop setup'
      : 'Choose browser'
  const href = target?.url || '/#install-options'

  return (
    <a
      href={href}
      className={`btn install-primary ${compact ? 'nav-install-btn' : 'hero-btn-primary'}`}
      data-install-action="true"
      data-install-primary={primary ? 'true' : undefined}
      aria-label={label}
      target={target?.url ? '_blank' : undefined}
      rel={target?.url ? 'noopener noreferrer' : undefined}
    >
      {target?.url && (
        <img
          src={`/icons/${target.id}.svg`}
          alt=""
          width={compact ? 16 : 20}
          height={compact ? 16 : 20}
        />
      )}
      <span>{label}</span>
      <span aria-hidden="true">{target?.url ? '↗' : '→'}</span>
    </a>
  )
}

export function InstallAlsoBar() {
  const target = useInstallTarget()
  const mobile = target?.id === 'mobile'

  if (mobile) {
    return (
      <p className="hero-meta-line">
        Free core · No account needed · Desktop Chrome, Firefox&nbsp;&amp;&nbsp;Edge
      </p>
    )
  }

  const others = target?.id
    ? STORES.filter((store) => store.id !== target.id)
    : STORES

  return (
    <div className="hero-meta-line">
      <span>Free core · No account needed · Zero telemetry</span>
      <span className="hero-meta-stores" role="group" aria-label="Other desktop browser stores">
        <span>{target?.id ? 'Also for' : 'For'}</span>
        {others.map((store, idx) => (
          <span key={store.id} className="hero-meta-store-item">
            <a
              href={store.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${store.name} desktop extension store`}
            >
              <img src={`/icons/${store.id}.svg`} alt="" width="15" height="15" />
              <span>{store.name}</span>
            </a>
            {idx < others.length - 1 ? <span aria-hidden="true">·</span> : null}
          </span>
        ))}
      </span>
    </div>
  )
}

export function InstallOptions({ id }) {
  const target = useInstallTarget()
  const mobile = target?.id === 'mobile'
  const visibleStores = target?.url
    ? STORES.filter((store) => store.id !== target.id)
    : STORES

  return (
    <div className="install-options" id={id}>
      <p className="install-guidance">
        {mobile
          ? 'Desktop browser extension — copy this link to open on Chrome, Firefox, or Edge on your computer.'
          : target?.url
            ? 'Using another desktop browser? Open its store\u00A0page:'
            : 'Choose Chrome, Firefox, or Edge on your computer to\u00A0install.'}
      </p>

      {mobile && (
        <div style={{ marginBottom: '10px' }}>
          <CopyDesktopLinkButton />
        </div>
      )}

      <div className="install-store-links" role="group" aria-label="Desktop browser stores">
        {visibleStores.map((store) => (
          <a
            key={store.id}
            href={store.url}
            target="_blank"
            rel="noopener noreferrer"
            className="install-store-chip"
            aria-label={`${store.name} desktop extension store`}
          >
            <img src={`/icons/${store.id}.svg`} alt="" width="18" height="18" />
            <span>{store.name}</span>
          </a>
        ))}
      </div>
    </div>
  )
}
