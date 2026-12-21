'use client'

import { useEffect, useState } from 'react'
import { Bell, Clock, Film, Home, Play, RotateCcw, Search, SlidersHorizontal, Tv, Zap } from 'lucide-react'
import PreviewButton from './PreviewButton'
import { InstallButton } from './InstallActions'

const VIDEOS = [
  { title: 'Painting a mountain landscape in watercolor', channel: 'Sketch Desk', duration: '24:10', thumb: 'hero-calm-landscape' },
  { title: 'Linear algebra made visual', channel: 'Learning Lab', duration: '27:40', thumb: 'thumb-lecture' },
  { title: '10 AI coding tricks everyone missed!', channel: 'Hype Stack', duration: '18:20', thumb: 'thumb-clutter' }
]

const UP_NEXT = [
  VIDEOS[2],
  { title: 'Why everyone is quitting…', duration: '14:05', thumb: 'upnext-2' },
  { title: 'I built this in ten minutes!', duration: '11:48', thumb: 'upnext-3' }
]

const DEFAULTS = { shorts: true, suggestions: true, comments: true, autoplay: true, limit: false, feed: 'hide' }
const ORIGINAL = { shorts: false, suggestions: false, comments: false, autoplay: false, limit: false, feed: 'show' }

function Toggle({ label, checked, onChange }) {
  return (
    <button type="button" className="sim-toggle" role="switch" aria-checked={checked} onClick={onChange}>
      {label}<span aria-hidden="true" />
    </button>
  )
}

function Shorts() {
  return (
    <div className="yt-shorts-section">
      <div className="yt-shorts-header"><Zap size={15} aria-hidden="true" /> Shorts</div>
      <div className="yt-shorts-row">
        {[1, 2, 3, 4].map(id => (
          <img key={id} src={`/screenshots/shorts-${id}.webp`} alt="" width="400" height="578" />
        ))}
      </div>
    </div>
  )
}

function Feed({ settings, openVideo }) {
  const capped = settings.feed === 'cap'
  return (
    <div className="yt-shell">
      <div className="yt-left-rail">
        <span className="yt-rail-item is-active"><Home size={16} /> Home</span>
        {!settings.shorts && <span className="yt-rail-item is-shorts-noisy"><Zap size={16} /> Shorts</span>}
        <span className="yt-rail-item"><Film size={16} /> Subscriptions</span>
      </div>
      <div className="yt-main">
        {settings.feed === 'hide' ? (
          <div className="yt-blank-home">
            <strong>Your home feed is hidden.</strong>
            <p>Search and subscriptions are still available.</p>
            <button type="button" className="btn btn-secondary" onClick={() => openVideo(VIDEOS[0])}>
              Open sample video
            </button>
          </div>
        ) : (
          <>
            {capped && <p className="sim-caption">Preview of videos 13–15</p>}
            <div className="yt-video-grid">
              {VIDEOS.map(video => (
                <button key={video.thumb} type="button" className="yt-video-card" onClick={() => openVideo(video)}>
                  <span className="yt-card-thumb">
                    <img src={`/screenshots/${video.thumb}.webp`} alt="" width="960" height="540" />
                    <span className="yt-card-dur">{video.duration}</span>
                  </span>
                  <span className="yt-card-text"><strong>{video.title}</strong><span>{video.channel}</span></span>
                </button>
              ))}
            </div>
            {capped && <p className="yt-caught-up-bar">You’re all caught up. That’s 15 videos.</p>}
          </>
        )}
        {!settings.shorts && <Shorts />}
      </div>
    </div>
  )
}

function WatchPage({ settings, video, minutes }) {
  const sidebar = !settings.suggestions || !settings.shorts
  return (
    <div className={`yt-main yt-watch-grid ${sidebar ? 'has-upnext' : ''}`}>
      <div className="yt-watch-main">
        <div className="yt-player-wrap">
          <img src={`/screenshots/${video.thumb}.webp`} alt="" width="960" height="540" />
          <div className="yt-player-controls">
            <span><Play size={12} fill="currentColor" /> 8:10 / {video.duration}</span>
            <span aria-live="polite">Autoplay {settings.autoplay ? 'off' : 'on'}</span>
          </div>
          {settings.limit && minutes >= 45 && (
            <div className="yt-limit-pause" role="status">
              <strong>Daily limit reached</strong>
              <p>Playback pauses after 45 minutes.</p>
            </div>
          )}
        </div>
        <h3 className="yt-watch-title">{video.title}</h3>
        <span className="yt-watch-channel">{video.channel}</span>
        {!settings.comments && (
          <div className="yt-comments-box">
            <strong>1,240 comments</strong>
            <p>Who else is watching this at 2 AM?</p>
          </div>
        )}
      </div>
      {sidebar && (
        <aside className="yt-upnext-col" aria-label="More to watch">
          {!settings.suggestions && (
            <>
              <strong className="yt-upnext-label">Up next</strong>
              {UP_NEXT.filter(item => item.thumb !== video.thumb).map(item => (
                <div className="yt-upnext-item" key={item.thumb}>
                  <div className="yt-upnext-thumb">
                    <img src={`/screenshots/${item.thumb}.webp`} alt="" width="640" height="360" />
                    <span>{item.duration}</span>
                  </div>
                  <div className="yt-upnext-text"><strong>{item.title}</strong></div>
                </div>
              ))}
            </>
          )}
          {!settings.shorts && <Shorts />}
        </aside>
      )}
    </div>
  )
}

export default function FocusWorkbench() {
  const [enabled, setEnabled] = useState(true)
  const [custom, setCustom] = useState(DEFAULTS)
  const [home, setHome] = useState(false)
  const [video, setVideo] = useState(VIDEOS[0])
  const [minutes, setMinutes] = useState(15)
  const settings = enabled ? custom : ORIGINAL

  useEffect(() => {
    const preview = new URLSearchParams(window.location.search).get('preview')
    if (preview === 'home' || preview === 'cap') setHome(true)
    if (preview === 'cap') setCustom({ ...DEFAULTS, feed: 'cap' })
    if (preview === 'limit') setCustom({ ...DEFAULTS, limit: true })
  }, [])

  function change(key, value) {
    setCustom({ ...settings, [key]: value })
    setEnabled(true)
  }

  function toggle(key, label) {
    return <Toggle label={label} checked={settings[key]} onChange={() => change(key, !settings[key])} />
  }

  return (
    <section id="demo" className="sim-section" aria-label="Interactive YouTube demo">
      <div className="sim-shell">
        <div className="sim-toolbar">
          <div className="sim-segmented" role="group" aria-label="Compare YouTube">
            <button type="button" aria-pressed={!enabled} onClick={() => setEnabled(false)}>Original</button>
            <button type="button" aria-pressed={enabled} onClick={() => setEnabled(true)}>
              With Intentional YT
            </button>
          </div>
        </div>

        <div className="yt-app">
          <div className="yt-topbar" aria-hidden="true">
            <div className="yt-logo">
              <span className="yt-logo-badge"><Play size={10} fill="currentColor" /></span>YouTube
            </div>
            <div className="yt-searchbox">
              <span className="yt-search-text">Search</span>
              <span className="yt-search-icon"><Search size={14} /></span>
            </div>
            <div className="yt-topbar-icons">
              <span className="yt-bell"><Bell size={16} />{!enabled && <i />}</span>
              <span className="yt-avatar">M</span>
            </div>
          </div>
          {home
            ? <Feed settings={settings} openVideo={(selected) => { setVideo(selected); setHome(false) }} />
            : <WatchPage settings={settings} video={video} minutes={minutes} />}
        </div>

        <div className="sim-controls">
          <h2><img src="/icons/icon.svg" alt="" width="24" height="24" /> Try the controls</h2>
          <div className="sim-segmented" role="group" aria-label="YouTube page">
            <button type="button" aria-pressed={!home} onClick={() => setHome(false)}><Tv size={15} /> Video</button>
            <button type="button" aria-pressed={home} onClick={() => setHome(true)}><Home size={15} /> Home</button>
          </div>
          {toggle('shorts', 'Hide Shorts')}
          {home ? (
            <label className="sim-feed-choice">
              Home feed
              <select value={settings.feed} onChange={event => change('feed', event.target.value)}>
                <option value="hide">Hide feed</option>
                <option value="cap">Limit to 15 videos</option>
                <option value="show">Show all</option>
              </select>
            </label>
          ) : (
            <>
              {toggle('suggestions', 'Hide suggested videos')}
              {toggle('comments', 'Hide comments')}
              {toggle('autoplay', 'Turn off autoplay')}
              {toggle('limit', 'Set a daily limit')}
              {settings.limit && (
                <div className="sim-budget">
                  <span aria-live="polite"><Clock size={14} /> {minutes} / 45 min</span>
                  <button type="button" className="sim-link" onClick={() => setMinutes(minutes >= 45 ? 15 : minutes + 15)}>
                    {minutes >= 45 ? <><RotateCcw size={14} /> Reset</> : '+15 min'}
                  </button>
                </div>
              )}
            </>
          )}
          <PreviewButton className="sim-link" content={!home && settings.limit ? 'limit' : 'popup'}>
            <SlidersHorizontal size={15} /> View extension settings
          </PreviewButton>
        </div>
      </div>
      <div className="sim-install">
        <p>Hide Shorts, filter your feed and set daily limits for free.</p>
        <InstallButton primary />
      </div>
    </section>
  )
}
