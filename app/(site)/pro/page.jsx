import { pageMetadata } from '@/src/config/seo'
import ProPage from '@/src/components/ProPage'

export const metadata = pageMetadata({
  title: 'Intentional YT Lifetime Pro — One-Time Upgrade',
  description: 'Upgrade once to Intentional YT Pro ($14.99 lifetime) for Mindful Intent Gate, Study-exempt daily limits, One-Video focus lock, strict commitment unlocks, and local analytics.',
  path: '/pro'
})

export default function ProRoutePage() {
  return <ProPage />
}
