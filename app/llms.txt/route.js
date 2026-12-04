import { APP_CONFIG } from '@/src/config/constants'
import { SITE_URL } from '@/src/config/seo'
import { faqItems } from '@/src/components/Faq'
import { getAllPosts } from '@/src/utils/blog'

export const dynamic = 'force-static'

// Reuse published answers and article metadata so this index stays aligned
// with the website instead of maintaining a second set of product claims.
export function GET() {
  const guides = getAllPosts().map(post =>
    `- [${post.title}](${SITE_URL}/blog/${post.slug}): ${post.description}`
  ).join('\n')
  const questions = faqItems.map(([question, answer]) =>
    `### ${question}\n\n${answer}`
  ).join('\n\n')

  return new Response(`# Intentional YT

> ${APP_CONFIG.description}

Official website: ${SITE_URL}/
Current version: ${APP_CONFIG.version}
Developer: manasdotio

## Product and pricing

- [Product, interactive demo, features, and FAQ](${SITE_URL}/): Free Forever core browser extension with local settings and no account required.
- [Intentional YT Lifetime Pro](${SITE_URL}/pro): Optional one-time $14.99 upgrade via Dodo Payments (automatic 7-day local trial included, no card required) unlocking Mindful Intent Gate, Study-exempt daily limit & Study allowlist schedules, One-Video focus sessions, Strict/Phrase Focus Lock unlocks, and Busiest Hours / CSV & JSON analytics export.
- [Curated YouTube Blocklists and Focus Tools](${SITE_URL}/tools): 1-click importable channel blocklists, clickbait keyword filters, study allowlists, and focus calculator.
- [YouTube Drama and Brainrot Channel Blocklist](${SITE_URL}/tools/youtube-drama-blocklist): 80+ curated drama, reaction, and ragebait channels to purge from search and recommendations.
- [YouTube Clickbait and Ragebait Keyword Filter List](${SITE_URL}/tools/youtube-clickbait-keywords): 60+ psychological trigger words to filter sensationalist titles.
- [Study-Only YouTube Allowlist](${SITE_URL}/tools/study-allowlist): 90+ verified computer science, mathematics, and university lecture channels.
- [YouTube Screen Time and Wasted Hours Calculator](${SITE_URL}/tools/screen-time-calculator): Interactive audit of annual rabbit-hole hours and recovery potential.
- [Privacy policy](${SITE_URL}/privacy): Extension settings, blocklists, and playback counters are stored locally.
- [Support on Ko-fi](${APP_CONFIG.kofiUrl}): Tip or sponsor the developer.
- [Feedback and support](${APP_CONFIG.feedbackFormUrl}): Report bugs and suggest features.

The extension controls YouTube in a supported desktop browser. It does not control the native YouTube phone app. Focus Lock adds friction to settings changes; it does not prevent disabling or uninstalling the extension. YouTube layout changes can affect blocking rules.

Source is available for inspection under the project LICENSE; current changes are not offered under an open-source license. Earlier MIT and third-party permissions remain unchanged.

## Installation

- [Chrome Web Store](${APP_CONFIG.chromeWebStoreUrl})
- [Microsoft Edge Add-ons](${APP_CONFIG.edgeAddonUrl})
- [Firefox Add-ons](${APP_CONFIG.firefoxAddonUrl})

## Guides

${guides}

## Frequently asked questions

${questions}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
