'use client'

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import { Check, Copy, Download, ExternalLink, Search, X } from 'lucide-react'
import { CURATED_PACKS } from '../data/curatedPacks'

export default function PresetPackTool({ packId }) {
  const pack = useMemo(
    () => CURATED_PACKS.find(p => p.id === packId) || CURATED_PACKS[0],
    [packId]
  )
  const [search, setSearch] = useState('')
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedList, setCopiedList] = useState(false)

  const hasChannels = pack.channels.length > 0
  const hasKeywords = pack.keywords.length > 0
  const items = hasChannels ? pack.channels : pack.keywords
  const itemLabel = hasChannels ? 'channels' : 'keywords'

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return items
    return items.filter(item => item.toLowerCase().includes(q))
  }, [items, search])

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(pack.code)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2500)
    } catch (_) {}
  }

  const handleCopyList = async () => {
    try {
      const chunks = []
      if (pack.channels.length > 0) chunks.push(pack.channels.join('\n'))
      if (pack.keywords.length > 0) chunks.push(pack.keywords.join('\n'))
      await navigator.clipboard.writeText(chunks.join('\n'))
      setCopiedList(true)
      setTimeout(() => setCopiedList(false), 2500)
    } catch (_) {}
  }

  const handleDownloadJson = () => {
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

  return (
    <div style={{ margin: '18px 0 28px' }}>
      <div className="utility-panel" style={{ marginBottom: '16px', padding: '18px 20px' }}>
        <div className="utility-action-bar" style={{ marginBottom: '14px' }}>
          <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            1-Click Extension Preset ({pack.rules.length} rules)
          </h2>
          <div className="utility-action-row">
            <Link href={pack.setupUrl} className="btn btn-primary" style={{ flex: '0 0 auto' }}>
              <span>1-Click Extension Setup</span>
              <ExternalLink size={14} aria-hidden="true" />
            </Link>
            <button type="button" onClick={handleCopyCode} className="btn btn-secondary" style={{ flex: '0 0 auto' }}>
              {copiedCode ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedCode ? 'Code Copied' : 'Copy Setup Code'}</span>
            </button>
            <button type="button" onClick={handleDownloadJson} className="btn btn-secondary" style={{ flex: '0 0 auto' }}>
              <Download size={14} aria-hidden="true" />
              <span>Save .JSON</span>
            </button>
            {(hasChannels || hasKeywords) && (
              <button type="button" onClick={handleCopyList} className="btn btn-secondary" style={{ flex: '0 0 auto' }}>
                {copiedList ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copiedList ? 'Copied Text' : 'Plain Text'}</span>
              </button>
            )}
          </div>
        </div>

        <div role="status" aria-live="polite" className="sr-only">
          {copiedCode ? 'Setup code copied.' : copiedList ? 'Plain text list copied.' : ''}
        </div>

        <div className="utility-pack-rules" style={{ paddingTop: '14px', borderTop: '1px solid var(--border)', marginBottom: 0 }}>
          {pack.rules.map(rule => (
            <span key={rule} className="utility-rule-tag">
              <Check size={12} strokeWidth={2.5} aria-hidden="true" />
              <span>{rule}</span>
            </span>
          ))}
        </div>
      </div>

      {items.length > 0 && (
        <div className="utility-panel">
          <div className="utility-toolbar">
            <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, fontVariantNumeric: 'tabular-nums' }}>
              Included {itemLabel} ({filteredItems.length} of {items.length})
            </h3>
            <div className="utility-search-wrap" style={{ maxWidth: '300px' }}>
              <label htmlFor={`pack-search-${pack.id}`} className="sr-only">
                Search {itemLabel}
              </label>
              <Search size={15} className="utility-search-icon" aria-hidden="true" />
              <input
                id={`pack-search-${pack.id}`}
                type="text"
                spellCheck={false}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Filter ${items.length} ${itemLabel}…`}
                className="utility-input utility-input-with-icon"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="utility-input-clear"
                  aria-label="Clear filter"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="utility-token-cloud">
            {filteredItems.map(item => (
              <span key={item} className="utility-token">{item}</span>
            ))}
            {filteredItems.length === 0 && (
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
                No matching {itemLabel} found.
              </p>
            )}
          </div>

          {hasChannels && hasKeywords && (
            <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, margin: '0 0 10px' }}>
                Also included: {pack.keywords.length} filtered keywords
              </h4>
              <div className="utility-token-cloud">
                {pack.keywords.map(kw => (
                  <span key={kw} className="utility-token">{kw}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
