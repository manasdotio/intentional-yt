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

function DesktopLinkButton({ primary = false }) {
  const [status, setStatus] = useState('ready')

  useEffect(() => {
    if (status !== 'copied') return
    const timeout = window.setTimeout(() => setStatus('ready'), 3200)
    return () => window.clearTimeout(timeout)
  }, [status])

  const url = new URL(window.location.pathname, APP_CONFIG.liveWebsiteUrl).href
  const sendLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: APP_CONFIG.shortName, url })
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }

  if (status === 'manual') {
    return (
      <label className="desktop-link-manual">
        Copy this link to open on your computer
        <input readOnly value={url}
          onFocus={(event) => event.target.select()} />
      </label>
    )
  }

  return (
    <button type="button" onClick={sendLink} aria-live="polite"
      className={primary ? 'btn btn-primary' : 'btn btn-secondary'}>
      {status === 'copied' ? (
        <><Check size={16} aria-hidden="true" /> Desktop link copied</>
      ) : navigator.share ? (
        <><Share2 size={16} aria-hidden="true" /> Send to my computer</>
      ) : (
        <><Copy size={16} aria-hidden="true" /> Copy desktop link</>
      )}
    </button>
  )
}

export function InstallButton({ compact = false, primary = false }) {
  const target = useInstallTarget()
  const mobile = target?.id === 'mobile'

  if (mobile && !compact) {
    return primary ? <DesktopLinkButton primary /> : null
  }

  const label = target?.url
    ? `Add to ${target.name}${compact ? '' : ' — Free'}`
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
        Free for desktop Chrome, Firefox and Edge. Open www.intentionalyt.me on your computer to install.
      </p>
    )
  }

  const others = target?.id
    ? STORES.filter((store) => store.id !== target.id)
    : STORES

  return (
    <div className="hero-meta-line">
      <span>No account needed · No tracking · <a className="hero-source" href="https://github.com/manasdotio/intentional-yt" target="_blank" rel="noopener noreferrer">View source</a></span>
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
          ? 'Open this link in Chrome, Firefox or Edge on your computer to install.'
          : target?.url
            ? 'Using another desktop browser? Open its store\u00A0page:'
            : 'Choose Chrome, Firefox, or Edge on your computer to\u00A0install.'}
      </p>

      {mobile && (
        <div style={{ marginBottom: '10px' }}>
          <DesktopLinkButton />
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
