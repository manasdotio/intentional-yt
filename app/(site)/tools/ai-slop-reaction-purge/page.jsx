import { pageMetadata } from '@/src/config/seo'
import PresetPackPage from '@/src/components/PresetPackPage'

const PATH = '/tools/ai-slop-reaction-purge'
const TITLE = 'AI-Slop & Reaction Bait YouTube Keyword Filter (36+ Triggers)'
const DESCRIPTION = 'Filter automated AI voiceover loops, low-effort reaction videos, and clickbait story hooks across YouTube feeds and search locally.'

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH
})

export default function AiSlopPurgePage() {
  return (
    <PresetPackPage
      packId="ai-slop-reaction-purge"
      path={PATH}
      breadcrumbName="AI-Slop & Reaction Filter"
      eyebrow="Keyword Filter Preset"
      accentColor="#d97706"
      title={TITLE}
      lead={DESCRIPTION}
      sections={[
        {
          heading: 'Clear automated filler and reaction reuploads from Search and Home feeds',
          paragraphs: [
            'Low-effort reaction clips, automated AI story voiceovers, and multi-part Shorts hooks flood YouTube search results whenever a major topic trends.',
            'This preset filters 36 common reaction and AI-slop trigger phrases locally in your browser while removing Shorts carousels, hiding irrelevant search shelves, disabling hover previews, and replacing screaming thumbnails with neutral frames.'
          ]
        },
        {
          heading: 'Customize keywords anytime with zero tracking',
          paragraphs: [
            'Browse every included keyword phrase in the searchable list above, copy plain text lines if you want to tweak words before importing, or combine this pack with the 80-channel Drama & Brainrot Blocklist.'
          ]
        }
      ]}
      faqs={[
        [
          'Will keyword filtering block normal tutorials or music?',
          'Only video cards whose titles contain the listed filter phrases are suppressed, leaving standard tutorials, music, and direct video URLs untouched.'
        ],
        [
          'Can I edit the keyword list after importing?',
          'Yes. Open the Filters tab in Intentional YT to add your own words or remove any phrase in one click.'
        ],
        [
          'Does keyword matching require signing into Google?',
          'No. Matching runs locally in desktop Chrome, Firefox, or Edge even when browsing signed out or in Incognito.'
        ]
      ]}
      relatedLinks={[
        { href: '/tools/youtube-drama-blocklist', label: 'Pair with the 80+ Drama & Brainrot Channel Blocklist' },
        { href: '/tools/youtube-clickbait-keywords', label: 'Test video titles in the Clickbait Headline Analyzer' },
        { href: '/blog/hide-youtube-videos-by-keyword', label: 'How to hide YouTube videos by keyword (Full Guide)' }
      ]}
    />
  )
}
