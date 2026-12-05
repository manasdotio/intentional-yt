import { pageMetadata } from '@/src/config/seo'
import PresetPackPage from '@/src/components/PresetPackPage'

const PATH = '/tools/calm-kids-youtube-shield'
const TITLE = 'Calm Kids YouTube Shield: Block Hyper-Stimulating Channels & Shorts'
const DESCRIPTION = '1-click YouTube safety preset for desktop browsers. Filters 35+ algorithmic kids channels and 25+ toy-unboxing keywords while hiding Shorts, autoplay, and comments.'

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH
})

export default function CalmKidsShieldPage() {
  return (
    <PresetPackPage
      packId="calm-kids-safe-shield"
      path={PATH}
      breadcrumbName="Calm Kids Shield"
      eyebrow="Kids Safety Preset"
      accentColor="#8b5cf6"
      title={TITLE}
      lead={DESCRIPTION}
      sections={[
        {
          heading: 'Why standard YouTube autoplay pulls kids into hyper-stimulating loops',
          paragraphs: [
            'Even when you start a calm educational clip on a shared family computer, YouTube autoplay, Shorts shelves, and hover previews rapidly pull young viewers toward fast-cut toy unboxing channels and algorithmic nursery loops.',
            'This preset turns off Shorts, disables autoplay and hover previews, hides comments, and filters 36 high-stimulation channels alongside 26 common unboxing and clickbait phrases locally in the browser.'
          ]
        },
        {
          heading: 'Pair this shield with Allowlist Mode or Focus Lock',
          paragraphs: [
            'Because blocklists filter out specific creators while leaving search open, families who want stricter boundaries can switch to Allowlist Mode in the Filters tab and approve only trusted channels like Sesame Street, PBS Kids, or Khan Academy Kids.',
            'Turn on Focus Lock with a 4-digit PIN in the Focus tab so rules cannot be toggled off accidentally during a viewing session. Note that Intentional YT operates inside the desktop browser and does not control the standalone YouTube phone app.'
          ]
        }
      ]}
      faqs={[
        [
          'Does this work when nobody is signed into a Google account?',
          'Yes. Blocklists and keyword filters run locally via browser extension storage, so they apply in signed-out profiles and shared family desktop accounts.'
        ],
        [
          'Can I customize the blocked channel or keyword list after importing?',
          'Yes. Open the Filters tab in Intentional YT after importing to add or remove any @handle or title keyword.'
        ],
        [
          'Does this prevent uninstalling the extension?',
          'No browser extension can block its own removal in browser settings. Focus Lock protects extension toggles behind a PIN and cooldown, and works best alongside a separate child browser profile.'
        ]
      ]}
      relatedLinks={[
        { href: '/blog/whitelist-youtube-channels-allowlist-guide', label: 'How to whitelist specific YouTube channels (Allowlist Mode guide)' },
        { href: '/blog/password-lock-youtube-blocker-focus-lock', label: 'How to password-lock your YouTube blocker with Focus Lock' },
        { href: '/tools', label: 'Browse all curated packs in the Tools Library' }
      ]}
    />
  )
}
