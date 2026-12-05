'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { AlertCircle, ArrowLeft, ArrowRight, Check, Copy, ExternalLink } from 'lucide-react'
import { APP_CONFIG } from '../config/constants'

function decodeSetup(hashOrCode) {
  if (!hashOrCode) return null
  let code = hashOrCode.trim()
  if (code.startsWith('#')) code = code.slice(1)
  if (code.includes('s=')) code = code.split('s=')[1]
  if (code.includes('p=')) code = code.split('p=')[1]
  code = code.split('&')[0].trim()
  if (!code) return null

  try {
    const b64 = code.replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64.padEnd(b64.length + (4 - (b64.length % 4)) % 4, '=')
    const jsonStr = decodeURIComponent(
      Array.prototype.map.call(atob(padded), c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
    )
    const parsed = JSON.parse(jsonStr)
    if (parsed && parsed.v === 1 && parsed.settings) {
      return { rawCode: code, ...parsed }
    }
  } catch (_) {}
  return null
}

export default function SetupShare() {
  const [preset, setPreset] = useState(null)
  const [manualInput, setManualInput] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [copied, setCopied] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    setIsLoaded(true)
    const hash = window.location.hash
    if (hash) {
      const decoded = decodeSetup(hash)
      if (decoded) {
        setPreset(decoded)
      } else {
        setErrorMsg('The preset code in the URL could not be decoded. Paste a valid setup code or link below.')
      }
    }
  }, [])

  const handleManualDecode = (e) => {
    e.preventDefault()
    const decoded = decodeSetup(manualInput)
    if (decoded) {
      setErrorMsg('')
      setPreset(decoded)
      window.location.hash = `s=${decoded.rawCode}`
    } else {
      setErrorMsg('Invalid or corrupted setup code. Paste a full setup link (#s=...) or base64url preset code.')
    }
  }

  const handleCopyCode = async () => {
    if (!preset) return
    try {
      await navigator.clipboard.writeText(preset.rawCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2400)
    } catch (_) {}
  }

  const s = preset?.settings || {}

  const rules = [
    { label: 'Hide Shorts & Reels', active: s.blockShorts },
    { label: 'Redirect Shorts to Normal Player', active: s.redirectShorts },
    { label: 'Hide Home Feed', active: s.blockHomeFeed },
    { label: 'Limit Home Feed (15 Calm Videos)', active: s.limitHomeFeed },
    { label: 'Hide Suggested Videos Beside Player', active: s.blockRecommended },
    { label: 'Hide Left Sidebar', active: s.blockSidebar },
    { label: 'Hide Comments & Discussion', active: s.blockComments },
    { label: 'Hide End Screen Suggestions & Cards', active: s.blockEndScreens || s.blockEndScreenVideowall || s.blockEndScreenCards },
    { label: 'Hide Explore & Trending Feeds', active: s.blockExploreAndTrending },
    { label: 'Hide Search Clutter & Irrelevant Shelves', active: s.blockIrrelevantSearchResults },
    { label: 'Hide Mix & Radio Playlists', active: s.blockMixPlaylists },
    { label: 'Disable Hover Previews', active: s.disableHoverPreviews },
    { label: 'Disable Video Autoplay', active: s.disableAutoplay },
    { label: 'Full-Window Theater Mode', active: s.fullWindowPlayer },
    { label: 'Hide Video Thumbnails', active: s.hideThumbnails },
    { label: 'Neutral Video Thumbnails (Anti-Clickbait)', active: s.neutralThumbnails },
    { label: 'Desaturate to Grayscale', active: s.grayscaleMode },
    { label: `Allowlist Mode (${s.allowlistAction === 'dim' ? 'Dim non-approved' : 'Hide non-approved'})`, active: s.filterMode === 'allowlist' }
  ].filter(r => r.active)

  return (
    <article className="utility-shell utility-shell-narrow">
      <nav aria-label="Breadcrumb" className="utility-crumb">
        <Link href="/">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Home</span>
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/tools">Curated Packs</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Shared Focus Setup</span>
      </nav>

      <header className="utility-header">
        <h1 className="utility-title">Shared Focus Setup</h1>
        <p className="utility-lead">
          Inspect any shared setup code and copy it into Intentional YT.
        </p>
      </header>

      {preset ? (
        <div className="utility-panel">
          <div className="utility-action-bar" style={{ marginBottom: '22px' }}>
            <div>
              <span className="utility-tag utility-tag-sage" style={{ marginBottom: '8px' }}>
                Decoded Preset
              </span>
              <h2 style={{ fontSize: '22px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                {preset.name || 'Custom Setup'}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="btn btn-primary"
            >
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              <span>{copied ? 'Code Copied' : 'Copy Setup Code'}</span>
            </button>
          </div>

          <div role="status" aria-live="polite" className="sr-only">
            {copied ? 'Setup code copied to clipboard.' : ''}
          </div>

          <div style={{ marginBottom: '22px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
              Active Focus Rules ({rules.length})
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '8px' }}>
              {rules.map((rule) => (
                <div key={rule.label} className="utility-rule-tag" style={{ padding: '10px 12px', fontSize: '13px' }}>
                  <Check size={15} strokeWidth={2.2} style={{ color: 'var(--story-ink)', flexShrink: 0 }} aria-hidden="true" />
                  <span>{rule.label}</span>
                </div>
              ))}
            </div>
          </div>

          {(s.channelBlocklist?.length > 0 || s.keywordBlocklist?.length > 0 || s.channelAllowlist?.length > 0) && (
            <div style={{ marginBottom: '22px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
                Included Filters
              </h3>
              <div className="utility-token-cloud">
                {s.channelAllowlist?.map((ch) => (
                  <span key={`allow-${ch}`} className="utility-tag utility-tag-sage">
                    Allow: {ch}
                  </span>
                ))}
                {s.channelBlocklist?.map((ch) => (
                  <span key={`ch-${ch}`} className="utility-tag utility-tag-danger">
                    Block: {ch}
                  </span>
                ))}
                {s.keywordBlocklist?.map((kw) => (
                  <span key={`kw-${kw}`} className="utility-tag">
                    Keyword: {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="utility-panel-subtle" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
              <span><strong>1.</strong> Copy Setup Code above</span>
              <span><strong>2.</strong> Open extension Options &gt; Import</span>
              <span><strong>3.</strong> Paste code and click Apply</span>
            </div>
          </div>

          <div style={{ marginTop: '16px' }}>
            <button
              type="button"
              className="utility-text-link"
              onClick={() => { setPreset(null); setManualInput(''); window.history.replaceState(null, '', '/setup') }}
            >
              Decode a different code
            </button>
          </div>
        </div>
      ) : isLoaded ? (
        <div className="utility-panel">
          <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)' }}>
            Inspect a Preset Code
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Paste a link or 1-click preset code below to inspect every rule before applying it.
          </p>
          <form onSubmit={handleManualDecode}>
            <label htmlFor="setup-code-input" className="utility-field-label">
              Preset link or setup code
            </label>
            <div className="utility-action-row">
              <input
                id="setup-code-input"
                type="text"
                spellCheck={false}
                autoComplete="off"
                value={manualInput}
                onChange={(e) => { setManualInput(e.target.value); if (errorMsg) setErrorMsg('') }}
                placeholder="Paste https://www.intentionalyt.me/setup#s=… or code"
                className="utility-input"
                style={{ flex: '1 1 260px' }}
              />
              <button type="submit" className="btn btn-primary" style={{ flex: '0 0 auto' }}>
                <span>Preview Preset</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
            {errorMsg && (
              <div className="utility-alert-error" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}
          </form>
        </div>
      ) : null}

      <div className="utility-panel-tinted" style={{ marginTop: '24px', textAlign: 'center' }}>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '14px' }}>
          Need the extension first? Install it on your desktop browser:
        </p>
        <div className="utility-action-row" style={{ justifyContent: 'center' }}>
          <a href={APP_CONFIG.chromeWebStoreUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ flex: '0 0 auto' }}>
            <span>Install for Chrome</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
          <a href={APP_CONFIG.firefoxAddonUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ flex: '0 0 auto' }}>
            <span>Install for Firefox</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  )
}
