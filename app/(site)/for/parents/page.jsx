import { pageMetadata } from '@/src/config/seo'
import PersonaLandingPage from '@/src/components/PersonaLandingPage'

const PATH = '/for/parents'
const TITLE = 'Calm Kids YouTube Shield & Parental Guardrails (Desktop)'
const DESCRIPTION = 'Filter over-stimulating toy unboxing loops, ElsaGate keywords, Shorts shelves, and autoplay on shared family desktops without cloud tracking.'

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH
})

export default function ParentsPage() {
  return (
    <PersonaLandingPage
      path={PATH}
      breadcrumbName="For Parents"
      title={TITLE}
      lead={DESCRIPTION}
      recommendedPackId="calm-kids-safe-shield"
      highlights={[
        {
          title: 'Calm Kids Blocklist (36 Channels + 26 Keywords)',
          desc: 'Hides hyper-stimulating nursery loops, toy-unboxing mills, and common shock keywords across search and feeds.'
        },
        {
          title: 'Shorts, Autoplay & Hover Previews Off',
          desc: 'Stops short vertical loops and automatic next-video queues from pulling kids into endless watching.'
        },
        {
          title: 'Comments & Live Chat Hidden',
          desc: 'Cleanly hides comment sections and live chat streams below videos on shared family browsers.'
        },
        {
          title: '4-Digit PIN Focus Lock',
          desc: 'Protect filter rules and daily time budgets behind a 4-digit PIN and optional cooldown delay.'
        }
      ]}
      honestNote="Focus Lock relies on browser extension storage and cannot prevent a technical teen from opening Chrome settings to disable or uninstall the extension, and it only applies to desktop browsers (not tablets or phone apps)."
      faqs={[
        [
          'Can I lock YouTube down strictly to 5 or 10 trusted educational channels?',
          'Yes. Switch from Blocklist mode to Allowlist mode in the Filters tab and add only the specific channels you approve.'
        ],
        [
          'Does this monitor or log what my child watches to an external dashboard?',
          'No. Everything runs 100% locally in the browser with zero analytics or remote tracking.'
        ],
        [
          'Can I combine this with a strict daily minute limit?',
          'Yes. Enable Daily Limit in the Focus tab and set a 30-minute or 45-minute cap that pauses playback when reached.'
        ]
      ]}
      relatedLinks={[
        { href: '/tools/calm-kids-youtube-shield', label: 'Inspect & copy the Calm Kids Shield (1-Click Import)' },
        { href: '/blog/password-lock-youtube-blocker-focus-lock', label: 'How to PIN-lock Intentional YT settings' },
        { href: '/blog/block-youtube-channels-without-signing-in', label: 'How channel blocking works without signing in' }
      ]}
    />
  )
}
