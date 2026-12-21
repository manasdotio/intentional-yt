import Link from 'next/link'
import ProductArt from './ProductArt'

function topic(slug) {
  if (slug.includes('focus-lock') || slug.includes('password-lock')) return ['compare', 'Focus lock']
  if (slug.includes('without-signing-in')) return ['filters', 'Guest blocking']
  if (slug.includes('channels')) return ['filters', 'Channel filters']
  if (slug.includes('keyword')) return ['filters', 'Keyword filters']
  if (slug.includes('thumbnail')) return ['filters', 'De-clickbait']
  if (slug.includes('home-feed') || slug.includes('doomscroll')) return ['feed', 'Anti-doomscroll']
  if (slug.includes('studying')) return ['feed', 'Study setup']
  if (slug.includes('work-hours')) return ['feed', 'Scheduled blocking']
  if (slug.includes('time-limit')) return ['time', 'Daily limits']
  if (slug.includes('open-source') || slug.includes('tracking')) return ['compare', 'Privacy & source']
  if (slug.includes('audit') || slug.includes('surfaces')) return ['feed', 'Original research']
  if (slug.includes('enhancer')) return ['compare', 'Extension stack']
  if (slug.includes('best-youtube-extensions')) return ['compare', 'Student stack']
  if (slug.includes('-vs-') || slug.includes('alternatives')) return ['compare', 'Comparison']
  return ['feed', 'Shorts & feeds']
}

function bindLastWords(text) {
  if (!text) return text
  const match = text.match(/^(.*)\s(\S{1,9})$/)
  return match ? `${match[1]}\u00A0${match[2]}` : text
}

export default function GuideCards({ posts, cleanArt = false }) {
  return (
    <div className="visual-guide-grid">
      {posts.map((post) => {
        const [kind, label] = topic(post.slug)
        return (
          <article className="visual-guide-card" key={post.slug}>
            <div className="guide-cover-link">
              {!cleanArt && post.image ? (
                <img
                  src={post.image}
                  alt=""
                  width="1200"
                  height="630"
                  loading="lazy"
                  className="guide-card-cover-img"
                />
              ) : (
                <ProductArt kind={kind} />
              )}
            </div>

            <div className="guide-card-copy">
              <h3>
                <Link href={`/blog/${post.slug}`} className="guide-card-stretched-link">
                  {post.title}
                </Link>
              </h3>
              {post.description && (
                <p className="guide-card-desc">{bindLastWords(post.description)}</p>
              )}
              <div className="guide-card-footer">
                <span>{post.topic || label} · {post.readTime}</span>
                <span className="guide-card-read" aria-hidden="true">
                  Read guide ↗
                </span>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
