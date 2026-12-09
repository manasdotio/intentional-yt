import Link from 'next/link'
import { getAllPosts } from '@/src/utils/blog'
import GuideCards from './GuideCards'

const FEATURED_SLUGS = [
  'youtube-recommendation-and-shorts-surfaces-audit',
  'intentional-yt-vs-unhook-vs-untrap',
  'set-youtube-daily-time-limit'
]

export default function Guides() {
  const all = getAllPosts()
  const posts = FEATURED_SLUGS
    .map((slug) => all.find((p) => p.slug === slug))
    .filter(Boolean)

  return (
    <section className="visual-guides" aria-labelledby="guides-title">
      <div className="visual-section-heading">
        <div>
          <h2 id="guides-title" className="section-title">Research &amp; comparisons</h2>
        </div>
        <Link href="/blog" className="visual-text-link">All {all.length} guides ↗</Link>
      </div>

      <GuideCards posts={posts} cleanArt />
    </section>
  )
}
