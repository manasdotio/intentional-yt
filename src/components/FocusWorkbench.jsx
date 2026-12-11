'use client'

import { useState } from 'react'
import {
  Bell,
  Check,
  Clock,
  Film,
  Home,
  Lock,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tv,
  Zap
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { APP_CONFIG } from '../config/constants'

const MODES = [
  { id: 'original', label: 'Original YouTube', noisy: true },
  { id: 'search-first', label: 'Search-First' },
  { id: 'cap-15', label: '15-Video Cap' },
  { id: 'daily-limit', label: 'Daily Limit' }
]

const CHIPS = ['All', 'Mathematics', 'Software', 'Gaming', 'Podcasts', 'Reactions']

const HOME_VIDEOS = [
  {
    id: 'lecture',
    title: 'Linear Algebra: Eigenvalues & Eigenvectors',
    channel: 'Learning Lab',
    initials: 'LL',
    views: '420K views · 2 weeks ago',
    duration: '27:40',
    thumb: '/screenshots/thumb-lecture.webp',
    alt: 'Chalkboard vector field diagram under warm lamp light'
  },
  {
    id: 'clickbait',
    title: '10x AI Coding Tricks Everyone MISSED!! 😱',
    calmTitle: '10x AI Coding Tricks Everyone MISSED!!',
    channel: 'Hype Stack',
    initials: 'HS',
    views: '1.8M views · 3 days ago',
    duration: '18:20',
    thumb: '/screenshots/thumb-clutter.webp',
    neutralThumb: '/screenshots/hero-calm-landscape.webp',
    alt: 'Vibrant gadget clickbait thumbnail'
  },
  {
    id: 'design',
    title: 'Archival Design Systems & Calm Typography',
    channel: 'Sketch Desk',
    initials: 'SD',
    views: '94K views · 5 days ago',
    duration: '24:10',
    thumb: '/screenshots/hero-calm-landscape.webp',
    alt: 'Calm river and sage hills landscape scene'
  }
]

const SHORTS_CARDS = [
  { id: 's1', title: 'Wait until the end!! 😱', views: '4.2M views', duration: '0:34', thumb: '/screenshots/shorts-1.webp' },
  { id: 's2', title: '99% miss this coding trick', views: '1.9M views', duration: '0:49', thumb: '/screenshots/shorts-2.webp' },
  { id: 's3', title: 'I tried quitting for 24h', views: '810K views', duration: '0:22', thumb: '/screenshots/shorts-3.webp' },
  { id: 's4', title: 'YouTube algorithm secret', views: '3.1M views', duration: '0:56', thumb: '/screenshots/shorts-4.webp' }
]

const UP_NEXT_VIDEOS = [
  {
    id: 'u1',
    title: '10x AI Coding Tricks Everyone MISSED!!',
    channel: 'Hype Stack',
    meta: '1.8M views · 3 days ago',
    duration: '18:20',
    thumb: '/screenshots/thumb-clutter.webp'
  },
  {
    id: 'u2',
    title: 'Why Everyone Is Quitting In 2026…',
    channel: 'Tech Drama',
    meta: '920K views · 1 day ago',
    duration: '14:05',
    thumb: '/screenshots/upnext-2.webp'
  },
  {
    id: 'u3',
    title: 'I Built Something INSANE In 10 Minutes',
    channel: 'Viral Dev',
    meta: '2.4M views · 4 days ago',
    duration: '11:48',
    thumb: '/screenshots/upnext-3.webp'
  }
]

export default function FocusWorkbench() {
  const { theme, mounted } = useTheme()
  const [modeId, setModeId] = useState('cap-15')
  const [view, setView] = useState('home') // 'home' | 'watch'
  const [showPopup, setShowPopup] = useState(false)
  const [minutes, setMinutes] = useState(15)

  const dailyCap = 45
  const isOriginal = modeId === 'original'
  const limitReached = modeId === 'daily-limit' && minutes >= dailyCap

  const popupSrc = modeId === 'daily-limit'
    ? (mounted && theme === 'dark' ? '/screenshots/product-limits-dark.webp' : '/screenshots/product-limits-light.webp')
    : (mounted && theme === 'dark' ? '/screenshots/hero-extension-dark.webp' : '/screenshots/hero-extension-light.webp')

  const selectMode = (id) => {
    setModeId(id)
    setShowPopup(false)
    if (id === 'daily-limit') {
      setView('watch')
    } else if (id === 'cap-15') {
      setView('home')
    }
  }

  return (
    <section id="demo" className="sim-section" aria-labelledby="sim-title">
      <div className="section-head">
        <h2 id="sim-title" className="section-title">
          See how YouTube changes.
        </h2>
        <p className="section-desc">
          Shown in 15-Video Cap by default—toggle Original YouTube to compare the clutter, or test Search-First, Daily Limit, and the Watch Page.
        </p>
      </div>

      <div className="sim-shell">
        {/* TOP MODE BAR */}
        <div className="sim-toolbar">
          <div className="sim-segmented" role="group" aria-label="YouTube protection modes">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`sim-seg-btn ${m.noisy ? 'is-off' : 'is-on'}`}
                aria-pressed={modeId === m.id && !showPopup}
                onClick={() => selectMode(m.id)}
              >
                {!m.noisy && modeId === m.id && !showPopup && <Check size={14} aria-hidden="true" />}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          <div className="sim-toolbar-right">
            <div className="sim-segmented" role="group" aria-label="YouTube page view">
              <button
                type="button"
                className="sim-seg-btn"
                aria-pressed={view === 'home' && !showPopup}
                onClick={() => { setView('home'); setShowPopup(false) }}
              >
                <Home size={14} aria-hidden="true" />
                <span>Home</span>
              </button>
              <button
                type="button"
                className="sim-seg-btn"
                aria-pressed={view === 'watch' && !showPopup}
                onClick={() => { setView('watch'); setShowPopup(false) }}
              >
                <Tv size={14} aria-hidden="true" />
                <span>Watch Page</span>
              </button>
            </div>

            <button
              type="button"
              className="sim-popup-pill"
              aria-pressed={showPopup}
              onClick={() => setShowPopup((v) => !v)}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>{showPopup ? 'Back to YouTube' : 'Real Popup'}</span>
            </button>
          </div>
        </div>

        {/* FULL-WIDTH AUTHENTIC BROWSER + YOUTUBE UI */}
        <div className="yt-browser">
          <div className="yt-browser-bar">
            <span className="sim-domain">
              <Lock size={13} aria-hidden="true" />
              <span>
                {showPopup
                  ? `popup.html · ${APP_CONFIG.versionShort}`
                  : view === 'watch'
                    ? 'youtube.com/watch?v=linear-algebra'
                    : 'youtube.com'}
              </span>
            </span>

            <span className={`sim-state-label ${isOriginal && !showPopup ? 'is-noisy' : 'is-calm'}`}>
              {showPopup
                ? modeId === 'daily-limit' ? 'Daily Limit Tab' : 'Block & Presets Tab'
                : isOriginal
                  ? 'Unfiltered YouTube'
                  : `${MODES.find((m) => m.id === modeId)?.label} active`}
            </span>
          </div>

          {showPopup ? (
            <div className="sim-popup-view">
              <img
                src={popupSrc}
                alt={`Intentional YT ${APP_CONFIG.versionShort} extension popup`}
                width="1080"
                height="1060"
              />
            </div>
          ) : (
            <div className="yt-app">
              {/* YOUTUBE TOP HEADER */}
              <div className="yt-topbar">
                <div className="yt-logo">
                  <span className="yt-logo-badge" aria-hidden="true">
                    <Play size={10} fill="currentColor" />
                  </span>
                  <span>YouTube</span>
                </div>

                <div className="yt-searchbox" aria-label="YouTube search bar">
                  <span className="yt-search-text">linear algebra eigenvalues</span>
                  <span className="yt-search-icon" aria-hidden="true">
                    <Search size={14} />
                  </span>
                </div>

                <div className="yt-topbar-icons">
                  {modeId === 'daily-limit' && (
                    <div className="yt-ext-timer-pill">
                      <Clock size={13} aria-hidden="true" />
                      <span>{minutes} / {dailyCap}m</span>
                    </div>
                  )}
                  <span className="yt-bell" aria-hidden="true">
                    <Bell size={15} />
                    {isOriginal && <i />}
                  </span>
                  <span className="yt-avatar" aria-hidden="true">M</span>
                </div>
              </div>

              {/* YOUTUBE BODY: LEFT NAV RAIL + MAIN CONTENT */}
              <div className={`yt-shell ${view === 'watch' ? 'is-watch' : ''}`}>
                {view === 'home' && (
                  <aside className="yt-left-rail" aria-label="YouTube navigation">
                    <button
                      type="button"
                      className="yt-rail-item is-active"
                      onClick={() => setView('home')}
                    >
                      <Home size={16} aria-hidden="true" />
                      <span>Home</span>
                    </button>

                    {isOriginal && (
                      <div className="yt-rail-item is-shorts-noisy">
                        <Zap size={16} aria-hidden="true" />
                        <span>Shorts</span>
                      </div>
                    )}

                    <div className="yt-rail-item">
                      <Film size={16} aria-hidden="true" />
                      <span>Subscriptions</span>
                    </div>
                  </aside>
                )}

                <div className="yt-main sim-fade" key={`${modeId}-${view}`}>
                  {view === 'home' ? (
                    isOriginal ? (
                      /* ORIGINAL NOISY YOUTUBE HOME FEED */
                      <>
                        <div className="yt-chips-row" aria-hidden="true">
                          {CHIPS.map((c, idx) => (
                            <span key={c} className={`yt-chip ${idx === 0 ? 'is-active' : ''}`}>
                              {c}
                            </span>
                          ))}
                        </div>

                        <div className="yt-video-grid">
                          {HOME_VIDEOS.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              className="yt-video-card"
                              onClick={() => setView('watch')}
                            >
                              <div className="yt-card-thumb">
                                <img src={v.thumb} alt={v.alt} width="960" height="540" />
                                <span className="yt-card-dur">{v.duration}</span>
                              </div>
                              <div className="yt-card-row">
                                <span className="yt-chan-avatar" aria-hidden="true">{v.initials}</span>
                                <div className="yt-card-text">
                                  <strong>{v.title}</strong>
                                  <span>{v.channel}</span>
                                  <span>{v.views}</span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>

                        <div className="yt-shorts-section">
                          <div className="yt-shorts-header">
                            <Zap size={15} aria-hidden="true" />
                            <span>Shorts</span>
                          </div>
                          <div className="yt-shorts-row">
                            {SHORTS_CARDS.map((s) => (
                              <div className="yt-short-tile" key={s.id}>
                                <div className="yt-short-poster">
                                  <img src={s.thumb} alt="" width="400" height="578" />
                                  <span className="yt-short-dur">{s.duration}</span>
                                </div>
                                <strong>{s.title}</strong>
                                <span>{s.views}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    ) : modeId === 'cap-15' ? (
                      /* 15-VIDEO CAP HOME FEED */
                      <>
                        <div className="yt-video-grid">
                          {HOME_VIDEOS.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              className="yt-video-card"
                              onClick={() => setView('watch')}
                            >
                              <div className="yt-card-thumb">
                                <img
                                  src={v.neutralThumb || v.thumb}
                                  alt={v.alt}
                                  width="960"
                                  height="540"
                                />
                                <span className="yt-card-dur">{v.duration}</span>
                              </div>
                              <div className="yt-card-row">
                                <span className="yt-chan-avatar" aria-hidden="true">{v.initials}</span>
                                <div className="yt-card-text">
                                  <strong>{v.calmTitle || v.title}</strong>
                                  <span>{v.channel}</span>
                                  <span>{v.views}</span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>

                        <div className="yt-caught-up-bar">
                          <Check size={16} aria-hidden="true" />
                          <span>You&apos;re all caught up · 15-video cap active (Shorts &amp; clickbait removed)</span>
                        </div>
                      </>
                    ) : (
                      /* SEARCH-FIRST OR DAILY LIMIT BLANK HOME */
                      <div className="yt-blank-home">
                        <div className="yt-blank-search">
                          <Search size={18} aria-hidden="true" />
                          <span>Search YouTube intentionally…</span>
                        </div>
                        <p>Home feed &amp; Shorts hidden</p>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setView('watch')}
                        >
                          Open sample video →
                        </button>
                      </div>
                    )
                  ) : (
                    /* YOUTUBE WATCH PAGE (ORIGINAL VS CALM) */
                    <div className={`yt-watch-grid ${isOriginal ? 'has-upnext' : ''}`}>
                      <div className="yt-watch-main">
                        <div className="yt-player-wrap">
                          <img
                            src="/screenshots/thumb-lecture.webp"
                            alt="Lecture video player"
                            width="960"
                            height="540"
                          />
                          <div className="yt-player-controls">
                            <span>14:22 / 27:40</span>
                            <span className={isOriginal ? 'is-noisy' : 'is-calm'}>
                              {isOriginal ? 'Autoplay ON' : 'Autoplay OFF'}
                            </span>
                          </div>

                          {limitReached && (
                            <div className="yt-limit-pause" role="status">
                              <strong>Daily limit reached ({dailyCap} min)</strong>
                              <p>YouTube paused here until tomorrow&apos;s reset.</p>
                            </div>
                          )}
                        </div>

                        <div className="yt-watch-meta">
                          <div>
                            <h3 className="yt-watch-title">Linear Algebra: Eigenvalues &amp; Eigenvectors</h3>
                            <div className="yt-watch-channel">
                              <span className="yt-chan-avatar" aria-hidden="true">LL</span>
                              <div>
                                <strong>Learning Lab</strong>
                                <span>420K views · {isOriginal ? '1,240 comments below' : 'Up Next & comments hidden'}</span>
                              </div>
                            </div>
                          </div>

                          {modeId === 'daily-limit' && (
                            <div className="yt-watch-budget-box">
                              <span className="sim-timer-readout">
                                Today: <strong>{minutes}</strong> / {dailyCap} min
                              </span>
                              {limitReached ? (
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  onClick={() => setMinutes(15)}
                                >
                                  <RotateCcw size={14} aria-hidden="true" />
                                  <span>Reset</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={() => setMinutes((m) => Math.min(m + 15, dailyCap))}
                                >
                                  <span>+15 min</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {isOriginal && (
                          <div className="yt-comments-box">
                            <strong>1,240 Comments</strong>
                            <p>Wait who else is watching this at 2 AM instead of sleeping lol</p>
                          </div>
                        )}
                      </div>

                      {isOriginal && (
                        <aside className="yt-upnext-col" aria-label="Algorithmic Up Next recommendations">
                          <span className="yt-upnext-label">Up next</span>
                          {UP_NEXT_VIDEOS.map((u) => (
                            <div className="yt-upnext-item" key={u.id}>
                              <div className="yt-upnext-thumb">
                                <img src={u.thumb} alt="" width="640" height="360" />
                                <span>{u.duration}</span>
                              </div>
                              <div className="yt-upnext-text">
                                <strong>{u.title}</strong>
                                <span>{u.channel}</span>
                                <span>{u.meta}</span>
                              </div>
                            </div>
                          ))}
                        </aside>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
