import { Suspense } from 'react'
import { pageMetadata } from '@/src/config/seo'
import ProSuccessPage from '@/src/components/ProSuccessPage'

export const metadata = {
  ...pageMetadata({
    title: 'Purchase Confirmation — Intentional YT Pro',
    description: 'Confirm your Intentional YT Lifetime Pro purchase and activate your license key in the extension.',
    path: '/pro/success'
  }),
  robots: {
    index: false,
    follow: false
  }
}

export default function ProSuccessRoutePage() {
  return (
    <Suspense
      fallback={
        <div style={{ maxWidth: '760px', margin: '0 auto', padding: '48px 16px', color: 'var(--text-secondary)' }}>
          Loading purchase confirmation…
        </div>
      }
    >
      <ProSuccessPage />
    </Suspense>
  )
}
