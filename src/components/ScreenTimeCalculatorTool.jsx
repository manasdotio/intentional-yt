'use client'

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Copy, Download } from 'lucide-react'
import { CURATED_PACKS } from '../data/curatedPacks'

export default function ScreenTimeCalculatorTool() {
  const [minutesPerDay, setMinutesPerDay] = useState(90)
  const [algoPct, setAlgoPct] = useState(65)
  const [hourlyRate, setHourlyRate] = useState(35)
  const [recoveryTargetMinutes, setRecoveryTargetMinutes] = useState(25)
  const [copiedSummary, setCopiedSummary] = useState(false)

  const newspaperPack = CURATED_PACKS.find(p => p.id === 'newspaper-anti-doomscroll') || CURATED_PACKS[6]

  const stats = useMemo(() => {
    const totalHoursPerYear = (minutesPerDay * 365) / 60
    const algorithmicHoursPerYear = totalHoursPerYear * (algoPct / 100)
    const annualDaysLost = algorithmicHoursPerYear / 24
    const annualCost = algorithmicHoursPerYear * hourlyRate
    const booksEquivalent = Math.round(algorithmicHoursPerYear / 5)

    const recoveredMinutesPerDay = Math.max(0, minutesPerDay - recoveryTargetMinutes)
    const recoveredHoursPerYear = Math.round((recoveredMinutesPerDay * 365) / 60)
    const recoveredDollarsPerYear = Math.round(recoveredHoursPerYear * hourlyRate)

    return {
      totalHoursPerYear: Math.round(totalHoursPerYear),
      algorithmicHoursPerYear: Math.round(algorithmicHoursPerYear),
      annualDaysLost: annualDaysLost.toFixed(1),
      annualCost: Math.round(annualCost).toLocaleString(),
      booksEquivalent,
      recoveredHoursPerYear,
      recoveredDollarsPerYear: recoveredDollarsPerYear.toLocaleString()
    }
  }, [minutesPerDay, algoPct, hourlyRate, recoveryTargetMinutes])

  const handleCopySummary = async () => {
    const summary = [
      `My YouTube Rabbit-Hole Audit (${minutesPerDay}m/day, ${algoPct}% algorithmic):`,
      `- ${stats.algorithmicHoursPerYear} hours/year (${stats.annualDaysLost} full days) lost to recommendations`,
      `- Equivalent to ${stats.booksEquivalent} books unread`,
      `- Capping YouTube at ${recoveryTargetMinutes}m/day reclaims ${stats.recoveredHoursPerYear} hours/year`,
      'Audited free at https://www.intentionalyt.me/tools/screen-time-calculator'
    ].join('\n')
    try {
      await navigator.clipboard.writeText(summary)
      setCopiedSummary(true)
      setTimeout(() => setCopiedSummary(false), 2500)
    } catch (_) {}
  }

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 630
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#eef3ef'
    ctx.fillRect(0, 0, 1200, 630)

    ctx.strokeStyle = '#cfdbd3'
    ctx.lineWidth = 2
    ctx.strokeRect(28, 28, 1144, 574)

    ctx.fillStyle = '#456653'
    ctx.font = '700 20px "Segoe UI", Arial, sans-serif'
    ctx.fillText('INTENTIONAL YT · ANNUAL SCREEN-TIME AUDIT', 68, 88)

    ctx.fillStyle = '#18261f'
    ctx.font = '800 50px "Segoe UI", Arial, sans-serif'
    ctx.fillText(`${stats.algorithmicHoursPerYear} hrs / year lost to recommendations`, 68, 170)

    ctx.fillStyle = '#4d6156'
    ctx.font = '500 25px "Segoe UI", Arial, sans-serif'
    ctx.fillText(
      `At ${minutesPerDay} min/day (${algoPct}% algorithmic) = ${stats.annualDaysLost} continuous 24h days`,
      68,
      222
    )

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(68, 276, 512, 180)
    ctx.fillRect(620, 276, 512, 180)
    ctx.strokeStyle = '#cfdbd3'
    ctx.strokeRect(68, 276, 512, 180)
    ctx.strokeRect(620, 276, 512, 180)

    ctx.fillStyle = '#4d6156'
    ctx.font = '700 18px "Segoe UI", Arial, sans-serif'
    ctx.fillText('OPPORTUNITY COST', 100, 326)
    ctx.fillText(`WITH A ${recoveryTargetMinutes}M DAILY CAP`, 652, 326)

    ctx.fillStyle = '#18261f'
    ctx.font = '800 46px "Segoe UI", Arial, sans-serif'
    ctx.fillText(`$${stats.annualCost}`, 100, 390)
    ctx.fillStyle = '#456653'
    ctx.fillText(`+${stats.recoveredHoursPerYear} hrs saved`, 652, 390)

    ctx.fillStyle = '#4d6156'
    ctx.font = '500 19px "Segoe UI", Arial, sans-serif'
    ctx.fillText(`At $${hourlyRate}/hr (${stats.booksEquivalent} books unread)`, 100, 428)
    ctx.fillText(`~$${stats.recoveredDollarsPerYear} in reclaimed focus value`, 652, 428)

    ctx.fillStyle = '#4d6156'
    ctx.font = '600 20px "Segoe UI", Arial, sans-serif'
    ctx.fillText('intentionalyt.me/tools/screen-time-calculator · 100% local, zero tracking', 68, 558)

    const link = document.createElement('a')
    link.download = `youtube-screen-time-audit-${stats.algorithmicHoursPerYear}hrs.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div style={{ margin: '28px 0' }}>
      <div className="utility-split">
        {/* Left Column: Sliders */}
        <div className="utility-panel">
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 22px' }}>
            Your Current Viewing Habits
          </h2>

          <div style={{ marginBottom: '22px' }}>
            <div className="utility-range-row">
              <label htmlFor="calc-minutes-day" className="utility-field-label" style={{ marginBottom: 0 }}>
                Daily YouTube watch time
              </label>
              <strong style={{ color: 'var(--text-primary)' }}>{minutesPerDay} min/day</strong>
            </div>
            <input
              id="calc-minutes-day"
              type="range"
              min="15"
              max="300"
              step="15"
              value={minutesPerDay}
              onChange={(e) => setMinutesPerDay(Number(e.target.value))}
              className="utility-range"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
              <span>15m</span>
              <span>90m</span>
              <span>300m (5h)</span>
            </div>
          </div>

          <div style={{ marginBottom: '22px' }}>
            <div className="utility-range-row">
              <label htmlFor="calc-algo-pct" className="utility-field-label" style={{ marginBottom: 0 }}>
                Watched via recommendations
              </label>
              <strong style={{ color: 'var(--accent-red)' }}>{algoPct}%</strong>
            </div>
            <input
              id="calc-algo-pct"
              type="range"
              min="10"
              max="95"
              step="5"
              value={algoPct}
              onChange={(e) => setAlgoPct(Number(e.target.value))}
              className="utility-range"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
              <span>10% (Targeted)</span>
              <span>70% (Avg)</span>
              <span>95% (Autoplay)</span>
            </div>
          </div>

          <div style={{ marginBottom: '22px' }}>
            <div className="utility-range-row">
              <label htmlFor="calc-hourly-rate" className="utility-field-label" style={{ marginBottom: 0 }}>
                Value of your time ($/hr)
              </label>
              <strong style={{ color: 'var(--accent-emerald)' }}>${hourlyRate}/hr</strong>
            </div>
            <input
              id="calc-hourly-rate"
              type="range"
              min="10"
              max="200"
              step="5"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(Number(e.target.value))}
              className="utility-range"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
              <span>$10</span>
              <span>$50</span>
              <span>$200</span>
            </div>
          </div>

          <div style={{ paddingTop: '18px', borderTop: '1px solid var(--border)' }}>
            <div className="utility-range-row">
              <label htmlFor="calc-target-cap" className="utility-field-label" style={{ marginBottom: 0 }}>
                Daily limit goal
              </label>
              <strong style={{ color: 'var(--accent-blue)' }}>{recoveryTargetMinutes} min/day</strong>
            </div>
            <input
              id="calc-target-cap"
              type="range"
              min="10"
              max="60"
              step="5"
              value={recoveryTargetMinutes}
              onChange={(e) => setRecoveryTargetMinutes(Number(e.target.value))}
              className="utility-range"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
              <span>10m</span>
              <span>25m (focused)</span>
              <span>60m</span>
            </div>
          </div>
        </div>

        {/* Right Column: Calculated Annual Cost */}
        <div className="utility-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '20px' }}>
          <div>
            <span className="utility-metric-label" style={{ color: 'var(--accent-red)' }}>
              Annual Algorithmic Drain
            </span>
            <div className="utility-metric-value" style={{ fontSize: 'clamp(30px, 4vw, 40px)', margin: '6px 0' }}>
              {stats.algorithmicHoursPerYear}{' '}
              <span style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-muted)' }}>Hours / year</span>
            </div>
            <p style={{ margin: '0 0 18px', fontSize: '14px', color: 'var(--accent-red)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
              Equivalent to {stats.annualDaysLost} continuous 24-hour days lost to recommendations.
            </p>

            <div className="utility-metrics-grid" style={{ marginBottom: '18px' }}>
              <div className="utility-metric-card">
                <span className="utility-metric-label">Opportunity Cost</span>
                <strong className="utility-metric-value" style={{ color: 'var(--accent-emerald)' }}>${stats.annualCost}</strong>
                <span className="utility-metric-sub">At ${hourlyRate}/hr</span>
              </div>
              <div className="utility-metric-card">
                <span className="utility-metric-label">Books Unread</span>
                <strong className="utility-metric-value">{stats.booksEquivalent}</strong>
                <span className="utility-metric-sub">At 5 hours per book</span>
              </div>
            </div>

            <div className="utility-panel-tinted" style={{ padding: '16px' }}>
              <strong style={{ display: 'block', fontSize: '13px', color: 'var(--story-ink)', marginBottom: '4px' }}>
                Focus Recovery Potential
              </strong>
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', lineHeight: 1.5, fontVariantNumeric: 'tabular-nums' }}>
                Enforcing a <strong>{recoveryTargetMinutes}-minute daily limit</strong> recovers{' '}
                <strong>{stats.recoveredHoursPerYear} hours</strong> and roughly{' '}
                <strong>${stats.recoveredDollarsPerYear}</strong> in focus value this year.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Link href={`/setup#s=${newspaperPack.code}`} className="btn btn-primary" style={{ width: '100%' }}>
              <span>Apply Newspaper Mode Preset ({recoveryTargetMinutes}m Cap)</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <div className="utility-action-row">
              <button type="button" onClick={handleDownloadCard} className="btn btn-secondary">
                <Download size={14} aria-hidden="true" />
                <span>Download Result Card</span>
              </button>
              <button type="button" onClick={handleCopySummary} className="btn btn-secondary">
                {copiedSummary ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copiedSummary ? 'Summary Copied' : 'Copy Summary'}</span>
              </button>
            </div>
            <div role="status" aria-live="polite" className="sr-only">
              {copiedSummary ? 'Audit summary copied to clipboard.' : ''}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
