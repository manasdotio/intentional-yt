import { pageMetadata } from '@/src/config/seo'
import { IS_LIVE_PRO_CHECKOUT } from '@/src/config/constants'
import ProPage from '@/src/components/ProPage'

export const metadata = pageMetadata({
  title: IS_LIVE_PRO_CHECKOUT
    ? 'Intentional YT Lifetime Pro — One-Time Upgrade'
    : 'Intentional YT Pro Preview — Free Open Beta',
  description: IS_LIVE_PRO_CHECKOUT
    ? 'Upgrade once to Intentional YT Pro ($14.99 lifetime) for Mindful Intent Gate, One-Video Focus Lock, Study Mode Suite, Weekly & 30-day insights, and Calm YouTube Themes.'
    : 'Try all upcoming Intentional YT Pro guardrails free during Open Pro Preview: Mindful Intent Gate, One-Video Focus Lock, Study Mode Suite, Deep Insights, and Calm YouTube Themes.',
  path: '/pro'
})

export default function ProRoutePage() {
  return <ProPage />
}
