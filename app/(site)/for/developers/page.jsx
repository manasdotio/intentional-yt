import { pageMetadata } from '@/src/config/seo'
import PersonaLandingPage from '@/src/components/PersonaLandingPage'

const PATH = '/for/developers'
const TITLE = 'Distraction-Free YouTube for Developers & Engineers'
const DESCRIPTION = 'Keep system design talks, CS lectures, and debugging walkthroughs open while stripping Shorts, ragebait thumbnails, and uBlock selector maintenance.'

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH
})

export default function DevelopersPage() {
  return (
    <PersonaLandingPage
      path={PATH}
      breadcrumbName="For Developers"
      title={TITLE}
      lead={DESCRIPTION}
      recommendedPackId="cs-coding-study-pack"
      highlights={[
        {
          title: 'CS & Engineering Allowlist',
          desc: 'Pre-configured list of 45+ vetted coding, architecture, low-level systems, and university engineering channels.'
        },
        {
          title: 'Zero Telemetry & Zero Dependencies',
          desc: 'Plain native JavaScript and document_start CSS with zero npm runtime bloat. Inspect source directly on GitHub.'
        },
        {
          title: 'Pairs Cleanly with uBlock Origin',
          desc: 'Keep uBlock Origin for ads and network trackers; let Intentional YT handle Shorts, 15-video caps, and daily playback budgets.'
        },
        {
          title: 'Neutral Video-Frame Thumbnails',
          desc: 'Replaces sensational creator thumbnails with unedited video frames while preserving exact duration badges.'
        }
      ]}
      honestNote="Current changes ship under a source-available license on GitHub rather than an OSI open-source license, and Intentional YT does not sync rules across devices via cloud accounts."
      faqs={[
        [
          'Why use this instead of a 20-line uBlock Origin custom filter?',
          'Hand-rolled uBlock cosmetic filters handle basic hiding well, but Intentional YT centrally maintains YouTube DOM selector updates, adds a 15-video Newspaper Mode cap, active playback timers, and Study allowlists.'
        ],
        [
          'Does background documentation audio burn my daily watch limit?',
          'Only active video playback counts toward daily limits. Idle paused tabs never drain your budget, and Pro users can exempt Study-tagged channels.'
        ],
        [
          'Does it make external network calls while I browse YouTube?',
          'Never in Free mode or during the 7-day local trial. Only voluntary paid Pro license keys verify once every 24 hours against Dodo Payments.'
        ]
      ]}
      relatedLinks={[
        { href: '/blog/intentional-yt-vs-ublock-origin-youtube-filters', label: 'Intentional YT vs. uBlock Origin custom filters' },
        { href: '/blog/open-source-youtube-extensions-without-tracking', label: '2026 Extension Privacy Ledger (permissions & source audit)' },
        { href: '/tools/deep-work-youtube-mode', label: 'Import Deep Work Search-Only Mode' }
      ]}
    />
  )
}
