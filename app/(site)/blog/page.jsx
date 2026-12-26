import Link from 'next/link'
import { pageMetadata } from '@/src/config/seo'
import { getAllPosts } from '@/src/utils/blog'
import BlogCatalog from '@/src/components/BlogCatalog'

export const metadata = pageMetadata({
  title: 'YouTube Focus Guides & Extension Comparisons',
  description: 'Learn how to hide YouTube Shorts, remove recommendations, and set daily watch limits. Practical setup guides and browser extension comparisons.',
  path: '/blog'
})

export default function BlogIndexPage() {
  const cards = getAllPosts().map(({ slug, title, description, image, topic, readTime }) =>
    ({ slug, title, description, image, topic, readTime })
  )
  return (
    <div className="visual-blog-page">
      <Link href="/" className="visual-text-link">← Back to home</Link>
      <div className="section-head" style={{ marginBottom: '24px' }}>
        <h1 className="section-title">YouTube focus guides</h1>
        <p className="section-desc">
          Research audits, tool comparisons, and step-by-step focus setups.
        </p>
      </div>
      <BlogCatalog posts={cards} />
    </div>
  )
}
