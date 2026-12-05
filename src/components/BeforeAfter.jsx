'use client'
import { useState, useRef } from 'react'
import Link from 'next/link'
import {
  Check,
  EyeOff,
  Film,
  Home,
  Infinity as InfinityIcon,
  MessageSquareOff,
  Play,
  Search,
  Tv
} from 'lucide-react'

const SURFACES = [
  { id: 'watch', label: 'Watch Page', Icon: Tv },
  { id: 'home', label: 'Home Feed', Icon: Home },
  { id: 'search', label: 'Search Results', Icon: Search }
]

export default function BeforeAfter() {
  const [surface, setSurface] = useState('watch')
  const tabRefs = useRef([])

  const onTabKeyDown = (event, index) => {
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % SURFACES.length
        : event.key === 'ArrowLeft'
          ? (index + SURFACES.length - 1) % SURFACES.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? SURFACES.length - 1
              : null
    if (next === null) return
    event.preventDefault()
    setSurface(SURFACES[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <section id="before-after" className="before-after-section" aria-labelledby="before-after-title">
      <div className="section-head">
        <h2 id="before-after-title" className="section-title">
          Hide Shorts and recommendations.
        </h2>
        <p className="section-desc">
          Compare default YouTube side by side with Intentional YT, or follow our{' '}
          <Link href="/blog/hide-youtube-shorts-and-recommendations">Shorts &amp; recommendations setup guide</Link>.
        </p>
      </div>

      <div className="before-after-switch" role="tablist" aria-label="Choose YouTube surface to compare">
        {SURFACES.map((item, idx) => {
          const Icon = item.Icon
          const selected = surface === item.id
          return (
            <button
              key={item.id}
              ref={(el) => { tabRefs.current[idx] = el }}
              type="button"
              role="tab"
              id={`ba-tab-${item.id}`}
              aria-controls={`ba-panel-${item.id}`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setSurface(item.id)}
              onKeyDown={(e) => onTabKeyDown(e, idx)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>

      <div
        id={`ba-panel-${surface}`}
        role="tabpanel"
        aria-labelledby={`ba-tab-${surface}`}
        className="ba-compare-grid"
      >
        {/* LEFT: WITHOUT INTENTIONAL YT */}
        <article className="ba-card ba-card-before">
          <header className="ba-card-head">
            <span className="ba-status-badge is-before">Before · Default YouTube</span>
            <span className="ba-url-pill">
              {surface === 'watch'
                ? 'youtube.com/watch'
                : surface === 'home'
                  ? 'youtube.com'
                  : 'youtube.com/results'}
            </span>
          </header>

          <div className="ba-browser-body" aria-hidden="true">
            {surface === 'watch' && (
              <>
                <div className="ba-watch-split">
                  <div>
                    <div className="ba-video-frame">
                      <img
                        src="/screenshots/hero-calm-landscape.webp"
                        alt=""
                        width="1000"
                        height="667"
                        loading="lazy"
                      />
                      <span className="ba-play-dot">
                        <Play size={16} fill="currentColor" />
                      </span>
                      <span className="ba-duration">14:22 / 27:40</span>
                    </div>
                    <div className="ba-video-title">Linear Algebra: Eigenvalues</div>
                    <div className="ba-noise-row">
                      <span className="ba-noise-chip">
                        <Film size={12} /> Shorts shelf (6 clips)
                      </span>
                      <span className="ba-noise-chip">
                        <MessageSquareOff size={12} /> 1,240 comments
                      </span>
                    </div>
                  </div>
                  <div className="ba-upnext-col">
                    <div className="ba-noise-box">Up Next (20+)</div>
                    <div className="ba-noise-box">Mix · Autoplay ON</div>
                    <div className="ba-noise-box">Recommended feed</div>
                  </div>
                </div>
              </>
            )}

            {surface === 'home' && (
              <>
                <div className="ba-feed-grid">
                  <div className="ba-feed-tile">
                    <span className="ba-tile-thumb" />
                    <span className="ba-tile-line" />
                  </div>
                  <div className="ba-feed-tile">
                    <span className="ba-tile-thumb" />
                    <span className="ba-tile-line" />
                  </div>
                  <div className="ba-feed-tile is-noise">
                    <span className="ba-noise-label">Shorts shelf (8)</span>
                  </div>
                  <div className="ba-feed-tile is-noise">
                    <span className="ba-noise-label">Breaking news</span>
                  </div>
                  <div className="ba-feed-tile is-noise">
                    <span className="ba-noise-label">Playables &amp; Mixes</span>
                  </div>
                  <div className="ba-feed-tile is-noise">
                    <span className="ba-noise-label">
                      <InfinityIcon size={12} /> Infinite scroll
                    </span>
                  </div>
                </div>
              </>
            )}

            {surface === 'search' && (
              <div className="ba-search-stack">
                <div className="ba-search-query">
                  <Search size={12} /> react useEffect cleanup
                </div>
                <div className="ba-result-row">
                  <span className="ba-result-thumb" />
                  <div>
                    <strong>React Docs: Synchronizing with Effects</strong>
                    <span>Direct query match · 18:40</span>
                  </div>
                </div>
                <div className="ba-noise-banner">Shorts carousel (4 reels inserted)</div>
                <div className="ba-noise-banner">&ldquo;People also watched&rdquo; &amp; &ldquo;For you&rdquo; shelves</div>
              </div>
            )}
          </div>

          <footer className="ba-card-foot is-before">
            <span className="ba-foot-dot" />
            <span>
              {surface === 'watch'
                ? '3 algorithmic traps around the player'
                : surface === 'home'
                  ? 'Endless feed with no stopping point'
                  : 'Detour shelves hijack query results'}
            </span>
          </footer>
        </article>

        {/* RIGHT: WITH INTENTIONAL YT */}
        <article className="ba-card ba-card-after">
          <header className="ba-card-head">
            <span className="ba-status-badge is-after">After · Intentional YT</span>
            <span className="ba-url-pill is-clean">
              {surface === 'watch'
                ? 'Theater + Clean Watch'
                : surface === 'home'
                  ? '15-Video Cap'
                  : 'Clean Search Only'}
            </span>
          </header>

          <div className="ba-browser-body" aria-hidden="true">
            {surface === 'watch' && (
              <div>
                <div className="ba-video-frame is-expanded">
                  <img
                    src="/screenshots/hero-calm-landscape.webp"
                    alt=""
                    width="1000"
                    height="667"
                    loading="lazy"
                  />
                  <span className="ba-play-dot">
                    <Play size={18} fill="currentColor" />
                  </span>
                  <span className="ba-duration">14:22 / 27:40</span>
                </div>
                <div className="ba-video-title">Linear Algebra: Eigenvalues · 3Blue1Brown</div>
                <div className="ba-clean-row">
                  <span className="ba-clean-chip">
                    <EyeOff size={12} /> Up Next hidden
                  </span>
                  <span className="ba-clean-chip">
                    <EyeOff size={12} /> Shorts blocked
                  </span>
                  <span className="ba-clean-chip">
                    <EyeOff size={12} /> Autoplay off
                  </span>
                </div>
              </div>
            )}

            {surface === 'home' && (
              <div>
                <div className="ba-feed-grid">
                  {['18:40', '27:10', '12:05', '41:20', '09:50', '15:30'].map((dur) => (
                    <div key={dur} className="ba-feed-tile is-clean">
                      <span className="ba-tile-thumb is-calm">
                        <small>{dur}</small>
                      </span>
                      <span className="ba-tile-line" />
                    </div>
                  ))}
                </div>
                <div className="ba-finish-bar">
                  <Check size={13} strokeWidth={2.5} />
                  <span>You&apos;re all caught up · Feed capped at 15 videos</span>
                </div>
              </div>
            )}

            {surface === 'search' && (
              <div className="ba-search-stack">
                <div className="ba-search-query is-clean">
                  <Search size={12} /> react useEffect cleanup
                </div>
                {[
                  { title: 'React Docs: Synchronizing with Effects', meta: '18:40 · Direct match' },
                  { title: 'Cleanup Functions & Subscriptions Explained', meta: '12:15 · Direct match' },
                  { title: 'Avoiding Stale Closures in React Hooks', meta: '24:05 · Direct match' }
                ].map((res) => (
                  <div key={res.title} className="ba-result-row is-clean">
                    <span className="ba-result-thumb is-calm" />
                    <div>
                      <strong>{res.title}</strong>
                      <span>{res.meta}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <footer className="ba-card-foot is-after">
            <Check size={14} strokeWidth={2.5} aria-hidden="true" />
            <span>
              {surface === 'watch'
                ? 'Only the video you opened stays visible'
                : surface === 'home'
                  ? 'Finite feed with a hard finish line'
                  : 'Pure query results — zero Shorts or suggestions'}
            </span>
          </footer>
        </article>
      </div>
    </section>
  )
}
