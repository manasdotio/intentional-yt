import Link from 'next/link'
import { getAllPosts } from '@/src/utils/blog'
import GuideCards from './GuideCards'

const FEATURED_SLUGS = [
  'youtube-recommendation-and-shorts-surfaces-audit',
  'best-unhook-alternatives-youtube-focus-extensions'
]

export default function Guides() {
  const all = getAllPosts()
  const posts = FEATURED_SLUGS
    .map((slug) => all.find((p) => p.slug === slug))
    .filter(Boolean)

  return (
    <section className="visual-guides compact-guides" aria-labelledby="guides-title">
      <div className="visual-section-heading">
        <h2 id="guides-title" className="section-title">Research &amp; comparisons</h2>
        <Link href="/blog" className="visual-text-link">All guides ↗</Link>
      </div>
      <GuideCards posts={posts} />
      <p id="comparison" className="comparison-shortcut">
        Comparing options? <Link href="/blog/intentional-yt-vs-unhook-vs-untrap">See Intentional YT vs Unhook vs UnTrap</Link>.
      </p>
    </section>
  )
}
