'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, Film, Home, Play, RotateCcw, Search, Shield, Sliders, Tv } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const PRESETS = {
  balanced: {
    homeMode: 'hide',
    shorts: true,
    recommendations: true,
    subscriptions: false,
    comments: false,
    neutralThumbnails: false,
    hideThumbnails: false,
    autoplay: true,
    grayscale: false
  },
  antiShorts: {
    homeMode: 'limit',
    shorts: true,
    recommendations: false,
    subscriptions: false,
    comments: false,
    neutralThumbnails: false,
    hideThumbnails: false,
    autoplay: true,
    grayscale: false
  },
  cap15: {
    homeMode: 'limit',
    shorts: true,
    recommendations: true,
    subscriptions: false,
    comments: false,
    neutralThumbnails: true,
    hideThumbnails: false,
    autoplay: true,
    grayscale: false
  },
  zen: {
    homeMode: 'hide',
    shorts: true,
    recommendations: true,
    subscriptions: true,
    comments: true,
    neutralThumbnails: false,
    hideThumbnails: true,
    autoplay: true,
    grayscale: false
  }
}

const PRESET_LABELS = {
  balanced: 'Balanced',
  antiShorts: 'Anti-Shorts',
  cap15: '15-Video Cap',
  zen: 'Deep Work'
}

const SAMPLE_VIDEOS = [
  {
    id: 'lesson',
    title: 'Understanding vector fields',
    channel: 'Learning Lab',
    handle: '@learninglab',
    duration: '12:00',
    thumb: '/screenshots/thumb-lecture.webp',
    alt: 'Chalkboard vector field diagram under warm lamp light'
  },
  {
    id: 'clutter',
    title: '10x AI coding tricks you missed!!',
    channel: 'Hype Stack',
    handle: '@hypestack',
    duration: '18:20',
    thumb: '/screenshots/thumb-clutter.webp',
    neutralThumb: '/screenshots/hero-calm-landscape.webp',
    alt: 'Vibrant gadget clickbait video thumbnail'
  },
  {
    id: 'drawing',
    title: 'Archival design systems & calm typography',
    channel: 'Sketch Desk',
    handle: '@sketchdesk',
    duration: '24:10',
    thumb: '/screenshots/hero-calm-landscape.webp',
    alt: 'Calm river and sage hills landscape scene'
  },
  {
    id: 'short',
    title: 'One quick CSS grid tip',
    channel: 'Sketch Desk',
    handle: '@sketchdesk',
    duration: '0:30',
    shorts: true,
    thumb: '/screenshots/thumb-clutter.webp',
    alt: 'Short vertical video thumbnail'
  }
]

const CAPTURES = [
  { id: 'overview', label: 'Block Tab', light: '/screenshots/hero-extension-light.webp', dark: '/screenshots/hero-extension-dark.webp', caption: 'Core surface toggles, presets & Home feed mode' },
  { id: 'filters', label: 'Filters', light: '/screenshots/product-filters-light.webp', dark: '/screenshots/product-filters-dark.webp', caption: 'Channel & keyword blocklists or Study Allowlist' },
  { id: 'limits', label: 'Daily Limit', light: '/screenshots/product-limits-light.webp', dark: '/screenshots/product-limits-dark.webp', caption: 'Active watch-time budget, 5-min warning & break toast' },
  { id: 'intent', label: 'Intent Gate', light: '/screenshots/product-intent-light.webp', dark: '/screenshots/product-intent-dark.webp', caption: 'Optional breathing pause before opening YouTube' },
  { id: 'lock', label: 'Focus Lock', light: '/screenshots/product-lock-light.webp', dark: '/screenshots/product-lock-dark.webp', caption: '4-digit PIN, friction phrase & unlock cooldown delay' },
  { id: 'schedule', label: 'Schedules', light: '/screenshots/product-schedule-light.webp', dark: '/screenshots/product-schedule-dark.webp', caption: 'Recurring weekday blocks & 1-click schedule profiles' }
]

function matchesKeyword(title, keyword) {
  const value = keyword.trim().toLowerCase()
  if (!value) return false
  if (value.length > 3) return title.toLowerCase().includes(value)
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp('(?:^|[\\s.,!?:;"\'()[\\]{}<>/\\\\#@\\-_])(' + escaped + ')(?:$|[\\s.,!?:;"\'()[\\]{}<>/\\\\#@\\-_])', 'i').test(title)
}

export default function FocusWorkbench() {
  const { theme, mounted } = useTheme()
  const [enabled, setEnabled] = useState(true)
  const [preset, setPreset] = useState('balanced')
  const [controls, setControls] = useState({ ...PRESETS.balanced })
  const [surface, setSurface] = useState('home')
  const [panelTab, setPanelTab] = useState('controls')
  const [captureId, setCaptureId] = useState('overview')

  const [channelInput, setChannelInput] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const [channelError, setChannelError] = useState('')
  const [keywordError, setKeywordError] = useState('')
  const [channels, setChannels] = useState([])
  const [keywords, setKeywords] = useState([])

  const [dailyLimit, setDailyLimit] = useState(false)
  const [limit, setLimit] = useState(45)
  const [reminder, setReminder] = useState(false)
  const [minutes, setMinutes] = useState(0)
  const [notice, setNotice] = useState('Balanced preset active: Home feed & Shorts hidden while search stays open.')

  const reached = enabled && dailyLimit && minutes >= limit
  const almost = enabled && dailyLimit && minutes < limit && limit - minutes <= 5
  const isOn = (key) => enabled && Boolean(controls[key])
  const homeMode = enabled ? controls.homeMode : 'show'

  const choosePreset = (id) => {
    setPreset(id)
    setControls({ ...PRESETS[id] })
    setEnabled(true)
    setNotice(`${PRESET_LABELS[id]} preset applied.`)
  }

  const updateControl = (patch, message) => {
    setControls((prev) => ({ ...prev, ...patch }))
    setPreset('custom')
    if (message) setNotice(message)
  }

  const resetAll = () => {
    setEnabled(true)
    setPreset('balanced')
    setControls({ ...PRESETS.balanced })
    setSurface('home')
    setChannels([])
    setKeywords([])
    setChannelInput('')
    setKeywordInput('')
    setChannelError('')
    setKeywordError('')
    setDailyLimit(false)
    setLimit(45)
    setReminder(false)
    setMinutes(0)
    setNotice('Workbench reset to Balanced defaults.')
  }

  const addFilter = (event, kind) => {
    event.preventDefault()
    const raw = kind === 'channel' ? channelInput : keywordInput
    const value = raw.trim()
    if (!value) {
      if (kind === 'channel') setChannelError('Enter a channel name or @handle first.')
      else setKeywordError('Enter a title keyword first.')
      return
    }
    if (kind === 'channel') {
      setChannelError('')
      setChannels((prev) => (prev.some((x) => x.toLowerCase() === value.toLowerCase()) ? prev : [...prev, value]))
      setChannelInput('')
    } else {
      setKeywordError('')
      setKeywords((prev) => (prev.some((x) => x.toLowerCase() === value.toLowerCase()) ? prev : [...prev, value]))
      setKeywordInput('')
    }
    setSurface('search')
    setNotice(`Added "${value}" filter — showing filtered Search results.`)
  }

  const simulateFiveMinutes = () => {
    if (reached) return
    const next = enabled && dailyLimit ? Math.min(minutes + 5, limit) : minutes + 5
    setMinutes(next)
    setSurface('watch')
    if (enabled && reminder && Math.floor(next / 30) > Math.floor(minutes / 30)) {
      setNotice('Break reminder: 30 minutes elapsed — step away briefly.')
    } else if (enabled && dailyLimit && next >= limit) {
      setNotice(`Daily limit (${limit} min) reached — playback paused.`)
    } else {
      setNotice(`Active watch time updated to ${next} min.`)
    }
  }

  const isFilteredOut = (video) => {
    if (!enabled) return false
    const channelMatch = channels.some((item) => [video.channel.toLowerCase(), video.handle.toLowerCase()].includes(item.toLowerCase()))
    const keywordMatch = keywords.some((item) => matchesKeyword(video.title, item))
    return channelMatch || keywordMatch
  }

  const visibleVideos = SAMPLE_VIDEOS.filter((v) => !(v.shorts && isOn('shorts')) && !isFilteredOut(v))
  const activeCapture = CAPTURES.find((c) => c.id === captureId) || CAPTURES[0]
  const captureSrc = mounted && theme === 'dark' ? activeCapture.dark : activeCapture.light

  const renderCard = (video) => {
    const thumbSrc = isOn('neutralThumbnails') && video.neutralThumb ? video.neutralThumb : video.thumb
    return (
      <article className="workbench-video-card" key={video.id} data-video={video.id}>
        <div className="workbench-thumb">
          {isOn('hideThumbnails') ? (
            <span className="workbench-thumb-hidden">Thumbnail hidden · {video.duration}</span>
          ) : (
            <img src={thumbSrc} alt={video.alt} width="960" height="540" loading="lazy" />
          )}
          <span className="workbench-duration">{video.duration}</span>
        </div>
        <strong className="workbench-card-title">{video.title}</strong>
        <span className="workbench-card-meta">
          {video.channel} {video.shorts ? '· Short' : `· ${video.handle}`}
        </span>
      </article>
    )
  }

  return (
    <section id="demo" className="workbench-section" aria-labelledby="workbench-title">
      <div className="section-head">
        <h2 id="workbench-title" className="section-title">
          Test every focus control live.
        </h2>
        <p className="section-desc">
          Switch presets, toggle the 15-video homepage cap, neutralize clickbait thumbnails, filter channels, and simulate daily watch budgets without installing anything.
        </p>
      </div>

      <div className="workbench-shell">
        <div className="workbench-topbar">
          <div className="workbench-presets" role="group" aria-label="Quick focus presets">
            {Object.entries(PRESET_LABELS).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="workbench-preset-btn"
                aria-pressed={preset === id && enabled}
                onClick={() => choosePreset(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="workbench-master-controls">
            <label className="workbench-switch-label">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => {
                  setEnabled(e.target.checked)
                  setNotice(e.target.checked ? 'Protections turned ON.' : 'Protections paused — default YouTube shown.')
                }}
              />
              <span>Protections {enabled ? 'ON' : 'OFF'}</span>
            </label>
            <button type="button" className="workbench-reset-btn" onClick={resetAll}>
              <RotateCcw size={14} aria-hidden="true" style={{ marginRight: '5px', verticalAlign: '-2px' }} />
              Reset
            </button>
          </div>
        </div>

        <div className="workbench-grid">
          {/* LEFT: YOUTUBE PREVIEW CANVAS */}
          <div className={`workbench-canvas ${isOn('grayscale') ? 'is-grayscale' : ''}`}>
            <div className="workbench-surface-bar">
              <div className="workbench-surface-tabs" role="group" aria-label="YouTube surface">
                {[
                  { id: 'home', label: 'Home Feed', Icon: Home },
                  { id: 'watch', label: 'Watch Page', Icon: Tv },
                  { id: 'search', label: 'Search Results', Icon: Search },
                  { id: 'subscriptions', label: 'Subscriptions', Icon: Film }
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className="workbench-surface-btn"
                    aria-pressed={surface === id}
                    onClick={() => setSurface(id)}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="workbench-status-banner" role="status" aria-live="polite">
              <Check size={15} aria-hidden="true" />
              <span>{notice}</span>
            </div>

            {surface === 'watch' ? (
              <div>
                <div className="workbench-watch-player">
                  <img
                    src="/screenshots/thumb-lecture.webp"
                    alt="Illustrated lecture video preview"
                    width="960"
                    height="540"
                    loading="lazy"
                  />
                  <div className="workbench-watch-bar">
                    Understanding vector fields · {isOn('autoplay') ? 'Autoplay off' : 'Autoplay on'}
                  </div>
                  {reached && (
                    <div className="workbench-limit-overlay" role="status">
                      <strong>Daily limit reached ({limit} min)</strong>
                      <p>Playback pauses here until tomorrow&apos;s 4:00 AM reset.</p>
                    </div>
                  )}
                </div>

                {almost && (
                  <div className="workbench-status-banner" style={{ marginTop: '12px' }} role="status">
                    <span>Early warning: {limit - minutes} minutes remaining today.</span>
                  </div>
                )}

                {!isOn('recommendations') && (
                  <div style={{ marginTop: '14px' }}>
                    <h3 style={{ fontSize: '15px', marginBottom: '10px' }}>Up next sidebar</h3>
                    <div className="workbench-video-grid">
                      {visibleVideos.filter((v) => v.id !== 'lesson').map(renderCard)}
                    </div>
                  </div>
                )}

                {!isOn('comments') && (
                  <div className="workbench-comments" style={{ marginTop: '14px' }}>
                    <h4>Comments</h4>
                    <p>Sample viewer: Clear explanation of eigenvectors without rushing the proof.</p>
                  </div>
                )}
              </div>
            ) : (surface === 'home' && homeMode === 'hide') || (surface === 'subscriptions' && isOn('subscriptions')) ? (
              <div className="workbench-empty">
                <strong>{surface === 'home' ? 'Home feed hidden' : 'Subscriptions feed hidden'}</strong>
                <p>Search intentionally for the lecture or channel you opened YouTube to watch.</p>
                <button type="button" className="btn btn-secondary" onClick={() => setSurface('search')}>
                  Inspect Search Results
                </button>
              </div>
            ) : (
              <div>
                <div className="workbench-video-grid">
                  {visibleVideos.map(renderCard)}
                </div>

                {surface === 'home' && homeMode === 'limit' && (
                  <div className="workbench-caught-up" style={{ marginTop: '14px' }}>
                    <Check size={16} aria-hidden="true" />
                    <span>You&apos;re all caught up · Home feed capped at 15 videos</span>
                  </div>
                )}

                {!visibleVideos.length && (
                  <div className="workbench-empty" style={{ marginTop: '12px' }}>
                    <strong>No videos match after your active filters</strong>
                    <p>Remove a channel or keyword chip to restore hidden sample cards.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT: EXTENSION-FAITHFUL CONTROLS */}
          <div className="workbench-panel">
            <div className="workbench-panel-tabs" role="tablist" aria-label="Workbench control panels">
              {[
                { id: 'controls', label: 'Controls' },
                { id: 'filters', label: 'Filters' },
                { id: 'time', label: 'Time & Lock' },
                { id: 'captures', label: 'Real Popup' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  className="workbench-panel-tab"
                  aria-selected={panelTab === tab.id}
                  onClick={() => setPanelTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {panelTab === 'controls' && (
              <div className="workbench-field-group">
                <label htmlFor="wb-home-mode">Home page videos</label>
                <select
                  id="wb-home-mode"
                  className="workbench-select"
                  value={controls.homeMode}
                  onChange={(e) => updateControl({ homeMode: e.target.value }, `Home feed set to "${e.target.value}".`)}
                >
                  <option value="hide">Hide all (search-first)</option>
                  <option value="limit">Cap at 15 videos (Anti-Doomscroll)</option>
                  <option value="show">Show full feed</option>
                </select>

                <div className="workbench-toggle-grid">
                  {[
                    ['shorts', 'Hide Shorts'],
                    ['recommendations', 'Hide Up Next'],
                    ['neutralThumbnails', 'Neutralize clickbait'],
                    ['hideThumbnails', 'Hide thumbnails'],
                    ['subscriptions', 'Hide subscriptions'],
                    ['comments', 'Hide comments'],
                    ['autoplay', 'Disable autoplay'],
                    ['grayscale', 'Grayscale YouTube']
                  ].map(([key, label]) => (
                    <label className="workbench-toggle-item" key={key}>
                      <input
                        type="checkbox"
                        checked={controls[key]}
                        onChange={() => updateControl({ [key]: !controls[key] }, `${label} ${!controls[key] ? 'enabled' : 'disabled'}.`)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {panelTab === 'filters' && (
              <div className="workbench-field-group">
                <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                  Channel filters match exact names or handles locally (try <strong>Hype Stack</strong> or <strong>@learninglab</strong>).
                </p>

                <form onSubmit={(e) => addFilter(e, 'channel')}>
                  <label htmlFor="wb-channel-input" className="workbench-control-label">Block channel or @handle</label>
                  <div className="workbench-input-row" style={{ marginTop: '6px' }}>
                    <input
                      id="wb-channel-input"
                      name="channelFilter"
                      className="workbench-input"
                      value={channelInput}
                      onChange={(e) => { setChannelInput(e.target.value); setChannelError('') }}
                      placeholder="e.g. Hype Stack…"
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={80}
                    />
                    <button type="submit" className="btn btn-secondary">Add</button>
                  </div>
                  {channelError && <p className="workbench-inline-hint" role="alert">{channelError}</p>}
                </form>

                {channels.length > 0 && (
                  <div className="workbench-chip-list">
                    {channels.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className="workbench-filter-chip"
                        onClick={() => setChannels((prev) => prev.filter((x) => x !== item))}
                        aria-label={`Remove channel filter ${item}`}
                      >
                        <span>{item}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={(e) => addFilter(e, 'keyword')}>
                  <label htmlFor="wb-keyword-input" className="workbench-control-label">Block title keyword</label>
                  <div className="workbench-input-row" style={{ marginTop: '6px' }}>
                    <input
                      id="wb-keyword-input"
                      name="keywordFilter"
                      className="workbench-input"
                      value={keywordInput}
                      onChange={(e) => { setKeywordInput(e.target.value); setKeywordError('') }}
                      placeholder="e.g. coding tricks…"
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={80}
                    />
                    <button type="submit" className="btn btn-secondary">Add</button>
                  </div>
                  {keywordError && <p className="workbench-inline-hint" role="alert">{keywordError}</p>}
                </form>

                {keywords.length > 0 && (
                  <div className="workbench-chip-list">
                    {keywords.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className="workbench-filter-chip"
                        onClick={() => setKeywords((prev) => prev.filter((x) => x !== item))}
                        aria-label={`Remove keyword filter ${item}`}
                      >
                        <span>{item}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {panelTab === 'time' && (
              <div className="workbench-field-group">
                <label className="workbench-toggle-item">
                  <input
                    type="checkbox"
                    checked={dailyLimit}
                    onChange={(e) => {
                      setDailyLimit(e.target.checked)
                      setSurface('watch')
                      setNotice(e.target.checked ? `Daily limit enabled (${limit} min).` : 'Daily limit turned off.')
                    }}
                  />
                  <span>Enforce daily playback budget</span>
                </label>

                <label htmlFor="wb-budget" className="workbench-control-label">Daily budget</label>
                <select
                  id="wb-budget"
                  className="workbench-select"
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                >
                  {[15, 30, 45, 60].map((val) => (
                    <option key={val} value={val}>{val} minutes / day</option>
                  ))}
                </select>

                <label className="workbench-toggle-item">
                  <input
                    type="checkbox"
                    checked={reminder}
                    onChange={(e) => setReminder(e.target.checked)}
                  />
                  <span>Gentle break toast every 30 min</span>
                </label>

                <div className="workbench-counter" aria-live="polite">
                  Today&apos;s playback: <strong>{minutes} min</strong>{dailyLimit ? ` / ${limit} min` : ' · No daily cap'}
                </div>

                <div className="workbench-time-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={reached}
                    onClick={simulateFiveMinutes}
                  >
                    <Play size={14} aria-hidden="true" />
                    <span>Simulate +5 min</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => { setMinutes(0); setNotice('Playback counter reset to 0 min.') }}
                  >
                    Reset timer
                  </button>
                </div>

                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Only active video playback counts (pauses &amp; buffering are ignored). Pair with Focus Lock PIN or Friction Phrase to prevent impulsive overrides.{' '}
                  <Link href="/blog/set-youtube-daily-time-limit" style={{ color: 'var(--accent-primary)', textDecoration: 'underline', fontWeight: 600 }}>
                    How limits work →
                  </Link>
                </p>
              </div>
            )}

            {panelTab === 'captures' && (
              <div className="workbench-field-group">
                <div className="workbench-presets" role="group" aria-label="Extension popup tabs">
                  {CAPTURES.map((cap) => (
                    <button
                      key={cap.id}
                      type="button"
                      className="workbench-preset-btn"
                      aria-pressed={captureId === cap.id}
                      onClick={() => setCaptureId(cap.id)}
                    >
                      {cap.label}
                    </button>
                  ))}
                </div>

                <figure className="workbench-capture-frame">
                  <img
                    src={captureSrc}
                    alt={`${activeCapture.label} inside Intentional YT v3.0.0 popup`}
                    width="1080"
                    height="1060"
                    loading="lazy"
                  />
                  <figcaption className="workbench-capture-caption">
                    <span>{activeCapture.caption}</span>
                    <a href={captureSrc} target="_blank" rel="noopener noreferrer">
                      Open full-size ↗
                    </a>
                  </figcaption>
                </figure>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
