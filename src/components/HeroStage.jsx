'use client'

import { useState } from 'react'
import { Check, Lock, Play, SlidersHorizontal } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { APP_CONFIG } from '../config/constants'

export default function HeroStage() {
  const { theme, mounted } = useTheme()
  const [protectedOn, setProtectedOn] = useState(true)
  const [showPopup, setShowPopup] = useState(false)

  const activePopupSrc = mounted && theme === 'dark'
    ? '/screenshots/hero-extension-dark.webp'
    : '/screenshots/hero-extension-light.webp'

  return (
    <div className="hero-stage" aria-label="Interactive YouTube protection preview">
      <div className="hero-stage-bar">
        <span className="hero-stage-domain">
          <Lock size={13} aria-hidden="true" />
          <span>{showPopup ? `popup.html · ${APP_CONFIG.versionShort} BETA` : 'youtube.com/watch'}</span>
        </span>

        <div className="hero-stage-controls">
          {!showPopup && (
            <div className="hero-mode-toggle" role="group" aria-label="Toggle Intentional YT protections">
              <button
                type="button"
                className="hero-mode-btn is-default-yt"
                aria-pressed={!protectedOn}
                onClick={() => setProtectedOn(false)}
              >
                Default YouTube
              </button>
              <button
                type="button"
                className="hero-mode-btn"
                aria-pressed={protectedOn}
                onClick={() => setProtectedOn(true)}
              >
                <Check size={13} aria-hidden="true" />
                <span>Intentional YT ON</span>
              </button>
            </div>
          )}

          <button
            type="button"
            className="hero-popup-toggle-btn"
            aria-pressed={showPopup}
            onClick={() => setShowPopup((v) => !v)}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span>{showPopup ? 'Back to YouTube preview' : 'Inspect v3.0.0 popup'}</span>
          </button>
        </div>
      </div>

      <div className="hero-stage-body">
        {showPopup ? (
          <div className="hero-popup-preview">
            <div className="hero-popup-shot">
              <img
                src={activePopupSrc}
                alt="Intentional YT v3.0.0 extension popup showing Open Pro Preview BETA badge and zero-flash toggles"
                width="1080"
                height="1060"
              />
            </div>
            <div className="hero-popup-notes">
              <h3>Actual v{APP_CONFIG.version} extension popup</h3>
              <ul>
                <li>
                  <Check size={15} aria-hidden="true" />
                  <span>Open Pro Preview (BETA) unlocked free with zero external requests</span>
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  <span>Zero-flash blocking injected at document_start CSS</span>
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  <span>26+ independent controls, presets &amp; daily playback budget</span>
                </li>
              </ul>
              <a href="#demo" className="btn btn-secondary">
                Try interactive workbench ↓
              </a>
            </div>
          </div>
        ) : (
          <>
            <div className="hero-yt-header">
              <span className="hero-yt-wordmark">
                <span className="hero-yt-play" aria-hidden="true">
                  <Play size={10} fill="currentColor" />
                </span>
                <span>YouTube</span>
              </span>
              <span className="hero-yt-search" aria-hidden="true">
                <span>linear algebra eigenvalues</span>
                <span>Search</span>
              </span>
            </div>

            <div key={protectedOn ? 'on' : 'off'} className={`hero-yt-grid hero-yt-animate ${protectedOn ? '' : 'has-sidebar'}`}>
              <div>
                <div className="hero-player-box">
                  <img
                    src="/screenshots/thumb-lecture.webp"
                    alt="Illustrated video player showing a calm lecture diagram of vector fields on a blackboard"
                    width="960"
                    height="540"
                    fetchPriority="high"
                  />
                  <div className="hero-player-chrome">
                    <span>14:22 / 27:40</span>
                    <div className="hero-player-track" aria-hidden="true">
                      <span />
                    </div>
                    <span>{protectedOn ? 'Autoplay off' : 'Autoplay on'}</span>
                  </div>
                </div>

                <div className="hero-video-meta">
                  <strong>Linear Algebra: Eigenvalues &amp; Eigenvectors</strong>
                  <span>@learninglab · {protectedOn ? 'Distraction-free watch view' : '1,240 comments · End screens on'}</span>
                </div>

                {protectedOn ? (
                  <div className="hero-cut-ledger" aria-label="Active surface rules">
                    <div className="hero-cut-row">
                      <span className="hero-cut-tag is-kept">Kept</span>
                      <span className="hero-cut-list">Video player · Search bar · Channel credit</span>
                    </div>
                    <div className="hero-cut-row">
                      <span className="hero-cut-tag is-cut">Cut pre-paint</span>
                      <span className="hero-cut-list">Shorts shelves · Up Next sidebar · Autoplay</span>
                    </div>
                  </div>
                ) : (
                  <div className="hero-shorts-strip" aria-label="Algorithmic Shorts row">
                    <div className="hero-short-tile">Short · 0:34</div>
                    <div className="hero-short-tile">Short · 0:49</div>
                    <div className="hero-short-tile">Short · 0:22</div>
                  </div>
                )}
              </div>

              {!protectedOn && (
                <div className="hero-noise-col" aria-label="Algorithmic sidebar recommendations">
                  <div className="hero-noise-card">
                    <img
                      src="/screenshots/thumb-clutter.webp"
                      alt=""
                      width="960"
                      height="540"
                    />
                    <div>
                      <strong>10x AI HACKS YOU MISSED!!</strong>
                      <span>Up Next · Autoplay</span>
                    </div>
                  </div>
                  <div className="hero-noise-card">
                    <img
                      src="/screenshots/thumb-clutter.webp"
                      alt=""
                      width="960"
                      height="540"
                    />
                    <div>
                      <strong>Endless Mix Playlist (50+)</strong>
                      <span>Algorithmic loop</span>
                    </div>
                  </div>
                  <div className="hero-noise-card">
                    <img
                      src="/screenshots/hero-calm-landscape.webp"
                      alt=""
                      width="1000"
                      height="667"
                    />
                    <div>
                      <strong>Recommended for you</strong>
                      <span>Sidebar feed</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="hero-stage-footer">
        <span>
          {showPopup
            ? 'Theme-synced v3.0.0 capture from ui/popup.html'
            : protectedOn
              ? 'Zero-flash CSS hides Shorts & Up Next before first paint.'
              : 'Flip back to Intentional YT ON to strip Shorts, sidebar & autoplay.'}
        </span>
        <a
          href={activePopupSrc}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open full-size popup ↗
        </a>
      </div>
    </div>
  )
}
