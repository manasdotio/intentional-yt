import { pageMetadata } from '@/src/config/seo'
import PresetPackPage from '@/src/components/PresetPackPage'

const PATH = '/tools/cable-news-political-filter'
const TITLE = 'Cable News & Political Ragebait YouTube Filter (30+ Channels)'
const DESCRIPTION = 'Mute 30+ 24/7 cable news networks and partisan commentary channels on desktop YouTube, hide Trending news hubs, neutralize clickbait thumbnails, and turn off comments.'

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH
})

export default function CableNewsFilterPage() {
  return (
    <PresetPackPage
      packId="cable-news-political-ragebait"
      path={PATH}
      breadcrumbName="Cable News Filter"
      eyebrow="Channel Blocklist Preset"
      accentColor="#dc2626"
      title={TITLE}
      lead={DESCRIPTION}
      sections={[
        {
          heading: 'Stop breaking-news loops from hijacking your workday',
          paragraphs: [
            'YouTube aggressively surfaces breaking-news shelves, partisan pundit clips, and outrage thumbnails on the homepage and in search sidebars—even when you opened the site to watch a coding tutorial or music set.',
            'Importing this preset suppresses 30 major cable news and commentary channels across feeds and search, hides Explore & Trending hubs, removes Shorts and comments, and swaps custom thumbnails for neutral mid-video frames.'
          ]
        },
        {
          heading: 'Keep full control over your own list',
          paragraphs: [
            'Everything runs locally in your browser with zero external requests. You can inspect all 30 handles above, copy them as plain text to edit before importing, or remove individual channels later inside the Filters tab.'
          ]
        }
      ]}
      faqs={[
        [
          'Will this hide the channels in YouTube search results too?',
          'Yes. Unlike YouTube native "Don’t recommend channel", Intentional YT filters matching handles in search results, home feeds, and watch-page sidebars.'
        ],
        [
          'Can I still watch a video from one of these channels if someone sends me a direct link?',
          'Yes. The filter hides video cards in feeds and search results, but opening a direct watch URL still plays the video if you intentionally visit it.'
        ],
        [
          'Can I combine this with a work-hours schedule or daily limit?',
          'Yes. Pair this filter preset with Scheduled Blocking or a Daily Watch Limit in the Focus tab.'
        ]
      ]}
      relatedLinks={[
        { href: '/tools/youtube-drama-blocklist', label: 'YouTube Drama & Brainrot Channel Blocklist (80+ Channels)' },
        { href: '/blog/replace-clickbait-youtube-thumbnails-neutral-frames', label: 'How to replace clickbait thumbnails with neutral frames' },
        { href: '/tools', label: 'Browse all curated packs in the Tools Library' }
      ]}
    />
  )
}
