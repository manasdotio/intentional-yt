'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Lock, RotateCcw, ShieldCheck, Volume2 } from 'lucide-react'
import { APP_CONFIG } from '../config/constants'
import { CopyDesktopLinkButton, InstallAlsoBar, InstallButton, useInstallTarget } from './InstallActions'

export default function Hero() {
  const target = useInstallTarget()
  const isMobile = target?.id === 'mobile'
  const videoRef = useRef(null)
  const [fullPlaying, setFullPlaying] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    const onChange = () => setPrefersReducedMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const startFullVideo = () => {
    setFullPlaying(true)
    const video = videoRef.current
    if (!video) return
    video.src = '/video/showcase.mp4'
    video.muted = false
    video.loop = false
    video.currentTime = 0
    video.play().catch(() => {})
  }

  const returnToPreview = () => {
    setFullPlaying(false)
    const video = videoRef.current
    if (!video) return
    video.src = '/video/showcase-preview.mp4'
    video.muted = true
    video.loop = true
    video.currentTime = 0
    if (!prefersReducedMotion) {
      video.play().catch(() => {})
    } else {
      video.pause()
    }
  }

  return (
    <section className="hero-calm" aria-labelledby="hero-heading">
      <div className="hero-copy">
        <h1 className="hero-title" id="hero-heading">
          Keep the videos. Lose the rabbit holes.
        </h1>
        <p className="hero-subtitle">{APP_CONFIG.description}</p>

        <div className="hero-actions">
          <InstallButton primary />
          {isMobile ? (
            <CopyDesktopLinkButton />
          ) : (
            <a href="#demo" className="hero-workbench-link">
              <span>Try live simulation</span>
              <span aria-hidden="true">↓</span>
            </a>
          )}
        </div>

        <InstallAlsoBar />

        <div className="hero-trust-row">
          <span className="hero-trust-item">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Free forever core · No account needed</span>
          </span>
          <span className="hero-trust-item">
            <Lock size={15} aria-hidden="true" />
            <span>Zero telemetry · youtube.com only</span>
          </span>
        </div>
      </div>

      <div className="hero-browser-shell">
        <div className="hero-browser-bar">
          <span className="sim-domain">
            <Lock size={12} aria-hidden="true" />
            <span>youtube.com · {fullPlaying ? '1:09 walkthrough' : 'preview'}</span>
          </span>

          {fullPlaying ? (
            <button
              type="button"
              className="hero-bar-action"
              onClick={returnToPreview}
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>Preview loop</span>
            </button>
          ) : (
            <button
              type="button"
              className="hero-bar-action is-accent"
              onClick={startFullVideo}
            >
              <Volume2 size={13} aria-hidden="true" />
              <span>Watch 1:09 with audio</span>
            </button>
          )}
        </div>

        <div className="hero-video-viewport">
          <video
            ref={videoRef}
            className="hero-video-el"
            src="/video/showcase-preview.mp4"
            poster="/video/showcase-poster.jpg"
            autoPlay={!prefersReducedMotion}
            loop={!fullPlaying}
            muted={!fullPlaying}
            controls={fullPlaying}
            playsInline
            preload="metadata"
            aria-label={
              fullPlaying
                ? 'Intentional YT 69-second walkthrough video with audio'
                : 'Silent looping preview of Intentional YT hiding the YouTube feed'
            }
            onEnded={() => {
              if (fullPlaying) returnToPreview()
            }}
          />

          {!fullPlaying && (
            <button
              type="button"
              className="hero-video-overlay-hit"
              onClick={startFullVideo}
              aria-label="Play full 1 minute 9 second walkthrough with audio"
            />
          )}
        </div>
      </div>
    </section>
  )
}
