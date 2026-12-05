import { pageMetadata } from '@/src/config/seo'
import PresetPackPage from '@/src/components/PresetPackPage'

const PATH = '/tools/youtube-newspaper-mode'
const TITLE = 'YouTube Newspaper Mode: Cap Your Home Feed at 15 Videos'
const DESCRIPTION = 'Turn YouTube into a finite morning paper. Caps your homepage feed at 15 videos, stops infinite scroll, hides Shorts and sidebar suggestions, and expands the player.'

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH
})

export default function NewspaperModePage() {
  return (
    <PresetPackPage
      packId="newspaper-anti-doomscroll"
      path={PATH}
      breadcrumbName="Newspaper Mode"
      eyebrow="Anti-Doomscroll Preset"
      accentColor="#0ea5e9"
      title={TITLE}
      lead={DESCRIPTION}
      sections={[
        {
          heading: 'A middle ground between blank search and infinite scroll',
          paragraphs: [
            'Completely blanking out the YouTube homepage works well during deep work, but sometimes you want to scan a finite batch of uploads without sliding into a two-hour rabbit hole.',
            'Newspaper Mode caps the homepage grid to 15 videos and halts infinite scroll with a clear finish marker ("You’re all caught up"). It also hides Shorts, redirects Shorts links to the regular player, removes sidebar recommendations beside the video, and neutralizes clickbait thumbnails.'
          ]
        },
        {
          heading: 'Why 15 videos works on desktop',
          paragraphs: [
            'Fifteen cards divide cleanly across 3-column and 5-column desktop YouTube grids without jagged gaps, giving you roughly one calm screen of options—like reading a daily front page with a real bottom.'
          ]
        }
      ]}
      faqs={[
        [
          'How is Newspaper Mode different from hiding the home feed completely?',
          'Hiding the home feed removes all homepage recommendations so only search and navigation remain. Newspaper Mode keeps a finite 15-video batch and stops infinite scrolling after card 15.'
        ],
        [
          'Does this work with a daily watch-time limit?',
          'Yes. You can import Newspaper Mode and still set a 30-minute or 45-minute daily limit in the Focus tab so playback pauses when your budget ends.'
        ],
        [
          'Does Newspaper Mode hide my Subscriptions page?',
          'No. Your Subscriptions feed remains accessible unless you explicitly enable Hide Subscriptions Feed.'
        ]
      ]}
      relatedLinks={[
        { href: '/blog/limit-youtube-home-feed-to-15-videos', label: 'How to limit the YouTube home feed to 15 videos (Setup Guide)' },
        { href: '/tools/screen-time-calculator', label: 'Calculate how many hours a 15-video cap & daily limit save' },
        { href: '/tools', label: 'Browse all curated packs in the Tools Library' }
      ]}
    />
  )
}
