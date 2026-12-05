import { pageMetadata } from '@/src/config/seo'
import PresetPackPage from '@/src/components/PresetPackPage'

const PATH = '/tools/deep-work-youtube-mode'
const TITLE = 'Deep Work Search-Only YouTube Mode (1-Click Preset)'
const DESCRIPTION = 'Blank your YouTube homepage, block Shorts and Up Next sidebars, neutralize clickbait thumbnails, and turn off autoplay in 1 click.'

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH
})

export default function DeepWorkModePage() {
  return (
    <PresetPackPage
      packId="deep-work-focus-mode"
      path={PATH}
      breadcrumbName="Deep Work Mode"
      eyebrow="Anti-Doomscroll Preset"
      accentColor="#2563eb"
      title={TITLE}
      lead={DESCRIPTION}
      sections={[
        {
          heading: 'Turn YouTube into a clean search-and-play utility during focus blocks',
          paragraphs: [
            'During coding sprints, writing blocks, or study sessions, seeing recommended grids on the homepage or Up Next cards beside a tutorial pulls attention off task before you realize you clicked away.',
            'Deep Work Mode strips away every algorithmic shelf on desktop YouTube, leaves only Search and direct links working, disables autoplay and hover previews, and replaces bright clickbait thumbnails with neutral video frames.'
          ]
        },
        {
          heading: 'Still reversible in seconds when work ends',
          paragraphs: [
            'All settings stay local inside Chrome, Edge, or Firefox with zero telemetry. When your workday ends, switch back to Newspaper Mode (15-Video Cap) or toggle individual controls directly inside the Intentional YT popup.'
          ]
        }
      ]}
      faqs={[
        [
          'Can I still watch lectures or tutorials sent by teammates?',
          'Yes. Direct video URLs, Playlists, Search results, and Subscriptions stay accessible unless you also hide Subscriptions.'
        ],
        [
          'How do I lock Deep Work Mode during finals or deadlines?',
          'Open the Focus tab inside Intentional YT and turn on Scheduled Blocking or a 4-digit PIN Focus Lock with a cooldown delay.'
        ],
        [
          'What does Neutral Thumbnails do?',
          'It replaces creator-designed custom thumbnails with plain mid-video frames while preserving video length stamps.'
        ]
      ]}
      relatedLinks={[
        { href: '/blog/block-youtube-during-work-hours', label: 'How to block YouTube distractions during work hours' },
        { href: '/tools/youtube-newspaper-mode', label: 'Need a gentler feed? Try Newspaper Mode (15-Video Cap)' },
        { href: '/tools', label: 'Browse all curated packs in the Tools Library' }
      ]}
    />
  )
}
