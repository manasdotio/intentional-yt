import { pageMetadata } from '@/src/config/seo'
import PersonaLandingPage from '@/src/components/PersonaLandingPage'

const PATH = '/for/students'
const TITLE = 'YouTube Focus Blocker for Students & Exam Prep'
const DESCRIPTION = 'Keep MIT lectures, calculus, and coding tutorials visible while hiding Shorts, algorithmic feeds, and Up Next detours locally in your browser.'

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH
})

export default function StudentsPage() {
  return (
    <PersonaLandingPage
      path={PATH}
      breadcrumbName="For Students"
      title={TITLE}
      lead={DESCRIPTION}
      recommendedPackId="stem-academic-allowlist"
      highlights={[
        {
          title: 'Study Allowlist (90+ Channels)',
          desc: 'Dim or hide non-academic creators while keeping MIT OpenCourseWare, 3Blue1Brown, Khan Academy, and StatQuest visible.'
        },
        {
          title: 'Weekday Focus Schedules',
          desc: 'Use the 1-click Deep Work schedule (Mon-Fri 9a-5p) or custom class windows to keep entertainment off during lectures.'
        },
        {
          title: 'Zero Shorts & Up Next Noise',
          desc: 'Removes Shorts shelves and right-hand suggested videos at document_start so research searches stay clean.'
        },
        {
          title: '4-Digit PIN Focus Lock',
          desc: 'Add a PIN and cooldown timer during exam weeks to prevent impulsive unblocking.'
        }
      ]}
      honestNote="Intentional YT runs on desktop browsers (Chrome, Firefox, Edge) and does not lock mobile phone YouTube apps or external social media sites like Reddit or Discord."
      faqs={[
        [
          'Can I keep my university lecture channels unlocked while limiting entertainment?',
          'Yes. Allowlist Mode is included free so you can keep approved educational channels clear, and the optional Pro Study-Exempt timer stops Study-tagged channels from burning daily limits.'
        ],
        [
          'Does this work on shared campus or library computers signed out of Google?',
          'Yes. Intentional YT runs completely locally without a Google account or extension login.'
        ],
        [
          'Can I share one focus setup with a study group?',
          'Yes. Copy any setup code from Settings or customize one in the Tools Library.'
        ]
      ]}
      relatedLinks={[
        { href: '/tools/study-allowlist', label: 'Inspect & copy the 90+ Study Allowlist' },
        { href: '/blog/best-youtube-extensions-for-students', label: 'Best YouTube extensions for students (Full Stack)' },
        { href: '/blog/use-youtube-for-studying-without-distractions', label: 'How to use YouTube for studying without distractions' }
      ]}
    />
  )
}
