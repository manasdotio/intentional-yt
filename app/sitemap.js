import { getAllPosts } from '@/src/utils/blog'
import { SITE_URL } from '@/src/config/seo'

export default function sitemap() {
  const posts = getAllPosts()
  const latestPostDate = posts
    .map(post => post.modified || post.date)
    .filter(Boolean)
    .sort()
    .at(-1)
  // Builds are not content updates. Only use actual editorial dates.
  return [
    { url: SITE_URL + '/' },
    {
      url: SITE_URL + '/blog',
      ...(latestPostDate ? { lastModified: latestPostDate } : {})
    },
    ...posts.map(post => ({
      url: SITE_URL + '/blog/' + post.slug,
      ...(post.modified || post.date ? { lastModified: post.modified || post.date } : {})
    })),
    { url: SITE_URL + '/tools' },
    { url: SITE_URL + '/tools/youtube-drama-blocklist' },
    { url: SITE_URL + '/tools/youtube-clickbait-keywords' },
    { url: SITE_URL + '/tools/study-allowlist' },
    { url: SITE_URL + '/tools/screen-time-calculator' },
    { url: SITE_URL + '/tools/calm-kids-youtube-shield' },
    { url: SITE_URL + '/tools/cable-news-political-filter' },
    { url: SITE_URL + '/tools/youtube-newspaper-mode' },
    { url: SITE_URL + '/tools/deep-work-youtube-mode' },
    { url: SITE_URL + '/tools/ai-slop-reaction-purge' },
    { url: SITE_URL + '/for/students' },
    { url: SITE_URL + '/for/developers' },
    { url: SITE_URL + '/for/parents' },
    { url: SITE_URL + '/for/adhd' },
    { url: SITE_URL + '/changelog' },
    { url: SITE_URL + '/setup' },
    { url: SITE_URL + '/pro' },
    { url: SITE_URL + '/privacy' }
  ]
}
