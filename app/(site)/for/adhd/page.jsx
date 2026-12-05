import { pageMetadata } from '@/src/config/seo'
import PersonaLandingPage from '@/src/components/PersonaLandingPage'

const PATH = '/for/adhd'
const TITLE = 'YouTube Distraction Blocker & Friction Guardrails for ADHD'
const DESCRIPTION = 'Replace endless algorithmic feeds with a finite 15-video front page, enforced daily watch limits, neutral thumbnails, and intentional pause friction.'

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH
})

export default function AdhdPage() {
  return (
    <PersonaLandingPage
      path={PATH}
      breadcrumbName="For ADHD Focus"
      title={TITLE}
      lead={DESCRIPTION}
      recommendedPackId="newspaper-anti-doomscroll"
      highlights={[
        {
          title: '15-Video Feed Cap (Newspaper Mode)',
          desc: 'Eliminates infinite homepage scroll with an explicit finish marker so time blindness never catches you scrolling row 20.'
        },
        {
          title: 'Enforced Daily Watch Budget + Warning',
          desc: 'Gives a 5-minute warning before pausing active playback automatically, unlike soft notifications dismissed in one tap.'
        },
        {
          title: 'Grayscale & Neutral Thumbnails',
          desc: 'Calms visual novelty triggers by swapping clickbait custom covers for plain video frames and muted colors.'
        },
        {
          title: 'Friction Phrases & Cooldown Locks',
          desc: 'Add PIN protection, mandatory break timers, or typed commitment friction before disabling focus protections.'
        }
      ]}
      honestNote="Intentional YT removes distraction triggers inside desktop Chrome, Firefox, and Edge browsers. For smartphone YouTube scrolling, pair this with native phone App Limits or removing mobile apps."
      faqs={[
        [
          'Why use the 15-video cap instead of hiding the homepage completely?',
          'Total blackouts often trigger impulsive unblocking when you feel bored. A 15-video Newspaper Mode gives a finite endpoint without making YouTube feel completely off-limits.'
        ],
        [
          'What stops me from just turning off the blocker when hyperfocused on distractions?',
          'Enabling Focus Lock adds a 4-digit PIN and timed cooldown delay before protected rules can change.'
        ],
        [
          'Does Intentional YT slow down browser tabs?',
          'No. Blocking styles inject directly via lightweight CSS at document_start with zero external npm dependencies.'
        ]
      ]}
      relatedLinks={[
        { href: '/tools/youtube-newspaper-mode', label: 'Import Newspaper Mode (15-Video Cap)' },
        { href: '/tools/screen-time-calculator', label: 'Audit your daily watch hours in the Calculator' },
        { href: '/blog/limit-youtube-home-feed-to-15-videos', label: 'Why a 15-video cap breaks infinite scroll loops' }
      ]}
    />
  )
}
