import { pageMetadata } from '@/src/config/seo'
import ProPage from '@/src/components/ProPage'

export const metadata = pageMetadata({
  title: 'Intentional YT Lifetime Pro — One-Time Upgrade',
  description: 'Upgrade once to Intentional YT Pro ($14.99 lifetime) for Mindful Intent Gate, One-Video Focus Lock, Study Mode Suite, Weekly & 30-day insights, and Calm YouTube Themes.',
  path: '/pro'
})

export default function ProRoutePage() {
  return <ProPage />
}
