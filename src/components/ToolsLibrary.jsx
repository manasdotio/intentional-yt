'use client'

import React, { useState, useMemo, useRef } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Link2,
  Microscope,
  Newspaper,
  Package,
  Scissors,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Tv,
  Type,
  X
} from 'lucide-react'
import { CURATED_PACKS } from '../data/curatedPacks'

const TOOL_TABS = [
  { id: 'packs', label: 'Curated Focus Packs', badge: `${CURATED_PACKS.length} Packs`, Icon: Package },
  { id: 'builder', label: 'Custom Preset Builder', badge: 'Setup Code', Icon: SlidersHorizontal }
]

const PACK_ICONS = {
  'brainrot-drama-purge': Ban,
  'clickbait-ragebait-cleanser': Scissors,
  'cs-coding-study-pack': Code2,
  'stem-academic-allowlist': Microscope,
  'calm-kids-safe-shield': ShieldCheck,
  'cable-news-political-ragebait': Tv,
  'newspaper-anti-doomscroll': Newspaper,
  'deep-work-focus-mode': Target,
  'ai-slop-reaction-purge': ShieldAlert
}

const PACK_CATEGORIES = [
  { id: 'all', label: `All Packs (${CURATED_PACKS.length})` },
  { id: 'channels', label: 'Drama & Ragebait' },
  { id: 'keywords', label: 'Clickbait Filter' },
  { id: 'study', label: 'Study & Academia' },
  { id: 'kids', label: 'Kids Safety' },
  { id: 'minimal', label: 'Anti-Doomscroll' }
]

function encodeSetupPayload(name, settings) {
  const payload = {
    v: 1,
    name: (name || 'Custom Setup').trim().slice(0, 50),
    created: Date.now(),
    settings
  }
  const jsonStr = JSON.stringify(payload)
  try {
    return btoa(encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (_, p1) => String.fromCharCode('0x' + p1)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  } catch (_) {
    return ''
  }
}

export default function ToolsLibrary() {
  const [activeTab, setActiveTab] = useState('packs')
  const tabRefs = useRef([])

  // Curated Packs state
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [copiedCodeId, setCopiedCodeId] = useState(null)
  const [copiedListId, setCopiedListId] = useState(null)
  const [expandedPacks, setExpandedPacks] = useState({})
  const [packFilterQueries, setPackFilterQueries] = useState({})

  // Preset Builder state
  const [customName, setCustomName] = useState('My Focus Preset')
  const [builderRules, setBuilderRules] = useState({
    blockShorts: true,
    redirectShorts: true,
    limitHomeFeed: true,
    blockRecommended: true,
    neutralThumbnails: true,
    fullWindowPlayer: true,
    blockComments: false,
    blockMixPlaylists: true,
    disableAutoplay: true
  })
  const [builderChannelsRaw, setBuilderChannelsRaw] = useState('@DramaAlert\n@SunnyV2\n@IShowSpeed\n@WatchMojo')
  const [builderKeywordsRaw, setBuilderKeywordsRaw] = useState('OMG, YOU WONT BELIEVE, EXPOSED, GONE WRONG, 3AM')
  const [builderFilterMode, setBuilderFilterMode] = useState('blocklist')
  const [builderCopied, setBuilderCopied] = useState(false)
  const [builderUrlCopied, setBuilderUrlCopied] = useState(false)

  const handleTabKeyDown = (event, index) => {
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % TOOL_TABS.length
        : event.key === 'ArrowLeft'
          ? (index + TOOL_TABS.length - 1) % TOOL_TABS.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? TOOL_TABS.length - 1
              : null
    if (next === null) return
    event.preventDefault()
    setActiveTab(TOOL_TABS[next].id)
    tabRefs.current[next]?.focus()
  }

  const toggleExpand = (id) => {
    setExpandedPacks(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const handleCopyCode = async (pack) => {
    try {
      await navigator.clipboard.writeText(pack.code)
      setCopiedCodeId(pack.id)
      setTimeout(() => setCopiedCodeId(null), 2500)
    } catch (_) {}
  }

  const handleCopyList = async (pack) => {
    try {
      const items = pack.channels.length > 0 ? pack.channels : pack.keywords
      await navigator.clipboard.writeText(items.join('\n'))
      setCopiedListId(pack.id)
      setTimeout(() => setCopiedListId(null), 2500)
    } catch (_) {}
  }

  const handleDownloadJson = (pack) => {
    const backupObj = {
      schemaVersion: 1,
      name: pack.name,
      exportedAt: new Date().toISOString(),
      settings: pack.settings
    }
    const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `intentional-yt-${pack.id}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredPacks = useMemo(() => {
    return CURATED_PACKS.filter(pack => {
      const matchesCategory = activeCategory === 'all' || pack.category === activeCategory
      if (!matchesCategory) return false

      if (!searchQuery.trim()) return true
      const q = searchQuery.toLowerCase().trim()
      return (
        pack.name.toLowerCase().includes(q) ||
        pack.description.toLowerCase().includes(q) ||
        pack.channels.some(ch => ch.toLowerCase().includes(q)) ||
        pack.keywords.some(kw => kw.toLowerCase().includes(q))
      )
    })
  }, [activeCategory, searchQuery])

  const builderParsedChannels = useMemo(() => {
    return builderChannelsRaw
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .map(s => (s.startsWith('@') ? s : `@${s}`))
  }, [builderChannelsRaw])

  const builderParsedKeywords = useMemo(() => {
    return builderKeywordsRaw
      .split(/[\n,]+/)
      .map(s => s.trim().toUpperCase())
      .filter(Boolean)
  }, [builderKeywordsRaw])

  const generatedBuilderSettings = useMemo(() => ({
    ...builderRules,
    filterMode: builderFilterMode,
    channelBlocklist: builderFilterMode === 'blocklist' ? builderParsedChannels : [],
    keywordBlocklist: builderParsedKeywords,
    channelAllowlist: builderFilterMode === 'allowlist' ? builderParsedChannels : []
  }), [builderRules, builderFilterMode, builderParsedChannels, builderParsedKeywords])

  const generatedBuilderCode = useMemo(
    () => encodeSetupPayload(customName, generatedBuilderSettings),
    [customName, generatedBuilderSettings]
  )

  const generatedBuilderUrl = useMemo(
    () => `https://www.intentionalyt.me/setup#s=${generatedBuilderCode}`,
    [generatedBuilderCode]
  )

  const handleCopyBuilderCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedBuilderCode)
      setBuilderCopied(true)
      setTimeout(() => setBuilderCopied(false), 2400)
    } catch (_) {}
  }

  const handleCopyBuilderUrl = async () => {
    try {
      await navigator.clipboard.writeText(generatedBuilderUrl)
      setBuilderUrlCopied(true)
      setTimeout(() => setBuilderUrlCopied(false), 2400)
    } catch (_) {}
  }

  const handleDownloadBuilderJson = () => {
    const backupObj = {
      schemaVersion: 1,
      name: customName,
      exportedAt: new Date().toISOString(),
      settings: generatedBuilderSettings
    }
    const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'intentional-yt-custom-setup.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="utility-shell">
      <nav aria-label="Breadcrumb" className="utility-crumb">
        <Link href="/">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Home</span>
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Free Focus Tools</span>
      </nav>

      <header className="utility-header">
        <h1 className="utility-title">YouTube Focus &amp; Clutter Toolkit</h1>
        <p className="utility-lead">
          Open a standalone tool or pick a 1-click focus pack — everything runs locally in your browser.
        </p>
      </header>

      <section aria-label="Standalone interactive tools" style={{ marginBottom: '28px' }}>
        <div className="utility-launcher-grid">
          <Link href="/tools/screen-time-calculator" className="utility-launcher-card">
            <span className="utility-icon-badge" style={{ '--badge-tone': '#e11d48' }}>
              <Clock size={19} aria-hidden="true" />
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="utility-launcher-title">
                <span>Screen-Time Calculator</span>
                <ArrowRight size={14} aria-hidden="true" style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </div>
              <p className="utility-launcher-desc">Audit annual autoplay hours &amp; export PNG card.</p>
            </div>
          </Link>

          <Link href="/tools/youtube-clickbait-keywords" className="utility-launcher-card">
            <span className="utility-icon-badge" style={{ '--badge-tone': '#ea580c' }}>
              <Type size={19} aria-hidden="true" />
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="utility-launcher-title">
                <span>Clickbait Title Tester</span>
                <ArrowRight size={14} aria-hidden="true" style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </div>
              <p className="utility-launcher-desc">Score video titles &amp; copy 61 trigger filters.</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className="utility-launcher-card"
            aria-pressed={activeTab === 'builder'}
          >
            <span className="utility-icon-badge" style={{ '--badge-tone': '#2563eb' }}>
              <SlidersHorizontal size={19} aria-hidden="true" />
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="utility-launcher-title">
                <span>Custom Preset Builder</span>
                <ArrowRight size={14} aria-hidden="true" style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </div>
              <p className="utility-launcher-desc">Combine toggles &amp; generate a share link.</p>
            </div>
          </button>

          <Link href="/setup" className="utility-launcher-card">
            <span className="utility-icon-badge" style={{ '--badge-tone': '#059669' }}>
              <KeyRound size={19} aria-hidden="true" />
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="utility-launcher-title">
                <span>Setup Code Decoder</span>
                <ArrowRight size={14} aria-hidden="true" style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </div>
              <p className="utility-launcher-desc">Inspect or copy any shared preset code.</p>
            </div>
          </Link>
        </div>
      </section>

      <div className="utility-tabs" role="tablist" aria-label="Preset packs and custom builder">
        {TOOL_TABS.map((tab, index) => {
          const isActive = activeTab === tab.id
          const Icon = tab.Icon
          return (
            <button
              key={tab.id}
              ref={el => { tabRefs.current[index] = el }}
              type="button"
              role="tab"
              id={`tools-tab-${tab.id}`}
              aria-controls={`tools-panel-${tab.id}`}
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={`utility-tab${isActive ? ' is-active' : ''}`}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{tab.label}</span>
              <span className="utility-tab-count">{tab.badge}</span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: CURATED BLOCKLISTS */}
      {activeTab === 'packs' && (
        <section role="tabpanel" id="tools-panel-packs" aria-labelledby="tools-tab-packs">
          <p className="utility-muted" style={{ marginBottom: '16px', fontSize: '13.5px' }}>
            Copy a setup code below, then paste it into Intentional YT &gt; Options &gt; Import.
          </p>

          <div className="utility-toolbar">
            <div className="utility-search-wrap">
              <label htmlFor="tools-pack-search" className="sr-only">
                Search channels, keywords, and packs
              </label>
              <Search size={16} className="utility-search-icon" aria-hidden="true" />
              <input
                id="tools-pack-search"
                type="text"
                spellCheck={false}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 300+ channels and keywords (e.g. @DramaAlert, mitocw, skibidi)…"
                className="utility-input utility-input-with-icon"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="utility-input-clear"
                  aria-label="Clear search"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="utility-chips" style={{ marginBottom: '22px' }}>
            {PACK_CATEGORIES.map(cat => {
              const isActive = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`utility-chip${isActive ? ' is-active' : ''}`}
                  aria-pressed={isActive}
                >
                  {cat.label}
                </button>
              )
            })}
          </div>

          <div className="utility-pack-grid">
            {filteredPacks.map(pack => {
              const hasChannels = pack.channels.length > 0
              const items = hasChannels ? pack.channels : pack.keywords
              const isExpanded = Boolean(expandedPacks[pack.id])
              const filterQuery = (packFilterQueries[pack.id] || '').toLowerCase()
              const displayedItems = filterQuery
                ? items.filter(it => it.toLowerCase().includes(filterQuery))
                : items
              const PackIcon = PACK_ICONS[pack.id] || Package

              return (
                <article key={pack.id} className="utility-pack-card">
                  <div>
                    <div className="utility-pack-head">
                      <span
                        className="utility-icon-badge"
                        style={{ '--badge-tone': pack.badgeColor || '#15803d' }}
                      >
                        <PackIcon size={19} aria-hidden="true" />
                      </span>
                      <div className="utility-pack-head-meta">
                        <span className="utility-tag utility-tag-sage">{pack.categoryLabel}</span>
                        {items.length > 0 && (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                            {items.length} {hasChannels ? 'channels' : 'keywords'}
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 className="utility-pack-title">{pack.name}</h2>
                    <p className="utility-pack-desc utility-pack-desc-clamp">{pack.description}</p>

                    <div className="utility-pack-rules">
                      {pack.rules.slice(0, 3).map((rule) => (
                        <span key={rule} className="utility-rule-tag">
                          <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                          <span>{rule}</span>
                        </span>
                      ))}
                      {pack.rules.length > 3 && (
                        <span className="utility-rule-tag">+{pack.rules.length - 3} more</span>
                      )}
                    </div>

                    {items.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() => toggleExpand(pack.id)}
                          className="utility-inspector-btn"
                          aria-expanded={isExpanded}
                        >
                          <span>
                            {isExpanded
                              ? 'Hide included items'
                              : `Inspect ${items.length} ${hasChannels ? 'channels' : 'keywords'}`}
                          </span>
                          {isExpanded ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                        </button>

                        {isExpanded && (
                          <div className="utility-inspector-drawer">
                            {items.length > 12 && (
                              <input
                                type="text"
                                spellCheck={false}
                                aria-label={`Filter ${pack.name} items`}
                                placeholder={`Filter ${items.length} items…`}
                                value={packFilterQueries[pack.id] || ''}
                                onChange={(e) => setPackFilterQueries({ ...packFilterQueries, [pack.id]: e.target.value })}
                                className="utility-input"
                                style={{ minHeight: '36px', padding: '6px 10px', fontSize: '12.5px', marginBottom: '10px' }}
                              />
                            )}
                            <div className="utility-token-cloud" style={{ maxHeight: '160px' }}>
                              {displayedItems.map((item) => (
                                <span key={item} className="utility-token">{item}</span>
                              ))}
                              {displayedItems.length === 0 && (
                                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No matching items.</span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="utility-pack-footer">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(pack)}
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                    >
                      {copiedCodeId === pack.id ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                      <span>{copiedCodeId === pack.id ? 'Code Copied' : 'Copy Setup Code'}</span>
                    </button>

                    <div className="utility-action-row">
                      <Link href={pack.setupUrl} className="btn btn-secondary" style={{ fontSize: '12.5px', padding: '7px 10px' }}>
                        <span>Preview</span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDownloadJson(pack)}
                        className="btn btn-secondary"
                        style={{ fontSize: '12.5px', padding: '7px 10px' }}
                      >
                        <Download size={12} aria-hidden="true" />
                        <span>.JSON</span>
                      </button>
                      {items.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleCopyList(pack)}
                          className="btn btn-secondary"
                          style={{ fontSize: '12.5px', padding: '7px 10px' }}
                        >
                          {copiedListId === pack.id ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                          <span>{copiedListId === pack.id ? 'Copied' : 'List'}</span>
                        </button>
                      )}
                    </div>

                    {pack.guideUrl && (
                      <Link href={pack.guideUrl} className="utility-text-link">
                        <span>Open dedicated pack page</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* TAB 2: CUSTOM PRESET BUILDER */}
      {activeTab === 'builder' && (
        <section role="tabpanel" id="tools-panel-builder" aria-labelledby="tools-tab-builder" className="utility-panel">
          <div style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '21px', fontWeight: 700, margin: '0 0 6px' }}>Custom YouTube Preset Builder</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
              Combine feed controls, channel lists, and keyword rules into one shareable setup link or import code.
            </p>
          </div>

          <div className="utility-split" style={{ marginBottom: '24px' }}>
            <div>
              <label htmlFor="builder-preset-name" className="utility-field-label">
                Preset Name
              </label>
              <input
                id="builder-preset-name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="utility-input"
                style={{ marginBottom: '18px' }}
              />

              <span className="utility-field-label" style={{ marginBottom: '10px' }}>Active Protection Rules</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  { key: 'blockShorts', label: 'Hide Shorts shelves and navigation' },
                  { key: 'redirectShorts', label: 'Redirect Shorts links to regular player' },
                  { key: 'limitHomeFeed', label: 'Limit Home Feed (15-video finish marker)' },
                  { key: 'blockRecommended', label: 'Hide suggested videos beside player' },
                  { key: 'neutralThumbnails', label: 'Neutral thumbnails (anti-clickbait frames)' },
                  { key: 'fullWindowPlayer', label: 'Expand player (theater mode)' },
                  { key: 'blockMixPlaylists', label: 'Hide YouTube Mix & Radio playlists' },
                  { key: 'blockComments', label: 'Hide video comments section' },
                  { key: 'disableAutoplay', label: 'Disable next video autoplay' }
                ].map(item => (
                  <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', color: 'var(--text-secondary)', cursor: 'pointer', minHeight: '28px' }}>
                    <input
                      type="checkbox"
                      checked={builderRules[item.key]}
                      onChange={(e) => setBuilderRules({ ...builderRules, [item.key]: e.target.checked })}
                      style={{ accentColor: 'var(--story-ink)', width: '16px', height: '16px' }}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label htmlFor="builder-channels-input" className="utility-field-label" style={{ marginBottom: 0 }}>
                  Channels ({builderParsedChannels.length})
                </label>
                <div className="utility-chips">
                  <button
                    type="button"
                    onClick={() => setBuilderFilterMode('blocklist')}
                    className={`utility-chip${builderFilterMode === 'blocklist' ? ' is-active' : ''}`}
                    style={{ minHeight: '28px', padding: '2px 10px', fontSize: '11.5px' }}
                  >
                    Blocklist
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuilderFilterMode('allowlist')}
                    className={`utility-chip${builderFilterMode === 'allowlist' ? ' is-active' : ''}`}
                    style={{ minHeight: '28px', padding: '2px 10px', fontSize: '11.5px' }}
                  >
                    Allowlist
                  </button>
                </div>
              </div>
              <textarea
                id="builder-channels-input"
                rows={5}
                spellCheck={false}
                value={builderChannelsRaw}
                onChange={(e) => setBuilderChannelsRaw(e.target.value)}
                placeholder="Enter @channel handles, one per line…"
                className="utility-textarea"
                style={{ marginBottom: '16px' }}
              />

              <label htmlFor="builder-keywords-input" className="utility-field-label">
                Clickbait Keywords ({builderParsedKeywords.length})
              </label>
              <textarea
                id="builder-keywords-input"
                rows={4}
                spellCheck={false}
                value={builderKeywordsRaw}
                onChange={(e) => setBuilderKeywordsRaw(e.target.value)}
                placeholder="Enter keywords separated by commas…"
                className="utility-textarea"
              />
            </div>
          </div>

          <div className="utility-panel-subtle">
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 12px' }}>Generated Preset</h3>
            <div className="utility-action-row" style={{ marginBottom: '12px', justifyContent: 'flex-start' }}>
              <button type="button" onClick={handleCopyBuilderCode} className="btn btn-primary" style={{ flex: '0 0 auto' }}>
                {builderCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{builderCopied ? 'Setup Code Copied' : 'Copy Setup Code'}</span>
              </button>
              <button type="button" onClick={handleCopyBuilderUrl} className="btn btn-secondary" style={{ flex: '0 0 auto' }}>
                {builderUrlCopied ? <Check size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
                <span>{builderUrlCopied ? 'Link Copied' : 'Copy Shareable Link'}</span>
              </button>
              <button type="button" onClick={handleDownloadBuilderJson} className="btn btn-secondary" style={{ flex: '0 0 auto' }}>
                <Download size={14} aria-hidden="true" />
                <span>Download .JSON</span>
              </button>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
              <strong>Share URL:</strong>{' '}
              <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-blue)' }}>
                {generatedBuilderUrl.slice(0, 88)}…
              </code>
            </div>
          </div>
        </section>
      )}

      <section className="utility-panel-tinted utility-action-bar" style={{ marginTop: '36px', marginBottom: 0 }}>
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 4px' }}>
            Built for privacy. Runs 100% in your browser.
          </h3>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: 0 }}>
            All presets, blocklists, and calculations run locally on your device without cookies or telemetry.
          </p>
        </div>
        <Link href="/setup" className="btn btn-secondary" style={{ flex: '0 0 auto' }}>
          <span>Open Preset Decoder</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </section>
    </div>
  )
}
