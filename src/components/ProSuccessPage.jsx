'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { APP_CONFIG, getDodoCheckoutUrl } from '../config/constants'

function getStatusBanner(status) {
  const normalized = (status || '').toLowerCase()
  if (normalized === 'succeeded' || normalized === 'active') {
    return {
      tone: 'success',
      badge: 'Payment Confirmed',
      title: 'Welcome to Intentional YT Lifetime Pro',
      body: 'Dodo Payments has processed your purchase and emailed your receipt and license key.'
    }
  }
  if (normalized === 'failed' || normalized === 'expired' || normalized === 'cancelled') {
    return {
      tone: 'error',
      badge: 'Checkout Incomplete',
      title: 'Your payment was not completed',
      body: 'No license key was issued for this checkout attempt. You can try again anytime from the Pro page.'
    }
  }
  return {
    tone: 'pending',
    badge: 'Confirming Purchase',
    title: 'Thank you for supporting Intentional YT',
    body: 'If your payment is still settling, Dodo Payments will email your license key as soon as confirmation completes.'
  }
}

export default function ProSuccessPage() {
  const searchParams = useSearchParams()
  const [copiedKey, setCopiedKey] = useState('')

  const status = searchParams.get('status') || ''
  const paymentId = searchParams.get('payment_id') || searchParams.get('subscription_id') || ''
  const email = searchParams.get('email') || ''
  const rawKeys = searchParams.get('license_key') || ''
  const keys = rawKeys
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  const banner = getStatusBanner(status)
  const retryUrl = (APP_CONFIG.dodoEnvironment === 'live_mode' && getDodoCheckoutUrl()) || '/pro'
  const isError = banner.tone === 'error'

  async function handleCopy(key) {
    try {
      await navigator.clipboard.writeText(key)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(''), 2200)
    } catch {
      setCopiedKey('')
    }
  }

  return (
    <article
      className="pro-success-page"
      style={{ maxWidth: '760px', margin: '0 auto', padding: '36px 16px 84px', boxSizing: 'border-box' }}
    >
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <Link href="/pro" className="btn btn-secondary">
          ← Back to Pro Details
        </Link>
        <Link href="/" className="btn btn-secondary">
          Home
        </Link>
      </div>

      <section
        style={{
          padding: '28px 24px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-md)',
          marginBottom: '24px'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            borderRadius: 'var(--radius-pill)',
            background: isError
              ? 'rgba(225, 29, 72, 0.12)'
              : banner.tone === 'success'
                ? 'var(--accent-emerald-subtle)'
                : 'var(--accent-blue-subtle)',
            color: isError
              ? 'var(--accent-red)'
              : banner.tone === 'success'
                ? 'var(--accent-emerald)'
                : 'var(--accent-blue)',
            fontSize: '12px',
            fontWeight: 600,
            marginBottom: '12px'
          }}
        >
          {banner.badge}
        </div>

        <h1
          style={{
            fontSize: 'clamp(1.5rem, 4vw, 2.1rem)',
            lineHeight: 1.2,
            color: 'var(--text-primary)',
            margin: '0 0 10px'
          }}
        >
          {banner.title}
        </h1>
        <p style={{ fontSize: '0.98rem', lineHeight: 1.6, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
          {banner.body}
        </p>

        {(email || paymentId) && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px 20px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              fontSize: '0.88rem',
              color: 'var(--text-secondary)',
              marginBottom: keys.length > 0 ? '18px' : '0'
            }}
          >
            {email && (
              <span style={{ overflowWrap: 'anywhere' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Receipt email:</strong> {email}
              </span>
            )}
            {paymentId && (
              <span style={{ fontFamily: 'var(--font-mono)', overflowWrap: 'anywhere' }}>
                <strong style={{ fontFamily: 'var(--font-sans)', color: 'var(--text-primary)' }}>Reference:</strong> {paymentId}
              </span>
            )}
          </div>
        )}

        {keys.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              Your License Key{keys.length > 1 ? 's' : ''} (valid on up to 5 browsers/devices):
            </div>
            {keys.map((key) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-accent)'
                }}
              >
                <code
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.95rem',
                    color: 'var(--text-primary)',
                    wordBreak: 'break-all',
                    overflowWrap: 'anywhere'
                  }}
                >
                  {key}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(key)}
                  className="btn btn-primary"
                  style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                >
                  {copiedKey === key ? 'Copied!' : 'Copy Key'}
                </button>
              </div>
            ))}
          </div>
        )}

        {isError && (
          <div style={{ marginTop: '18px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <a href={retryUrl} className="btn btn-primary">
              Try Checkout Again
            </a>
            <a href={APP_CONFIG.feedbackFormUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
              Contact Support ↗
            </a>
          </div>
        )}
      </section>

      <section
        style={{
          padding: '22px 24px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border)'
        }}
      >
        <h2 style={{ fontSize: '1.08rem', color: 'var(--text-primary)', margin: '0 0 10px' }}>
          Activate Pro in your browser extension
        </h2>
        <ol
          style={{
            margin: 0,
            paddingLeft: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            color: 'var(--text-secondary)',
            fontSize: '0.93rem',
            lineHeight: 1.55
          }}
        >
          <li>Click the Intentional YT icon in Chrome, Edge, or Firefox to open the extension popup.</li>
          <li>Click the top <strong>Pro / Trial / Upgrade</strong> pill to open the license dialog.</li>
          <li>Paste your license key from above (or from your Dodo Payments receipt email) and click <strong>Activate</strong>.</li>
        </ol>
      </section>
    </article>
  )
}
