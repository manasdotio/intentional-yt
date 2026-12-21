'use client'
import { useState, useMemo } from 'react'
import GuideCards from './GuideCards'

const CATEGORIES = [
  { id: 'all', label: 'All Guides' },
  { id: 'compare', label: 'Comparisons & Alternatives' },
  { id: 'research', label: 'Research & Audits' },
  { id: 'limits', label: 'Timers & Focus Modes' },
  { id: 'filters', label: 'Filters & Blocking' }
]

export function classifyPost(slug) {
  if (slug.includes('audit') || slug.includes('open-source') || slug.includes('tracking')) return 'research'
  if (slug.includes('-vs-') || slug.includes('alternatives') || slug.includes('enhancer') || slug.includes('best-youtube-extensions')) return 'compare'
  if (slug.includes('watch-time-on-pc') || slug.includes('time-limit') || slug.includes('focus-lock') || slug.includes('work-hours') || slug.includes('home-feed') || slug.includes('studying')) return 'limits'
  return 'filters'
}

export default function BlogCatalog({ posts }) {
  const [active, setActive] = useState('all')

  const counts = useMemo(() => {
    const map = { all: posts.length, compare: 0, research: 0, limits: 0, filters: 0 }
    for (const p of posts) {
      map[classifyPost(p.slug)] += 1
    }
    return map
  }, [posts])

  const filtered = useMemo(() => {
    if (active === 'all') return posts
    return posts.filter((p) => classifyPost(p.slug) === active)
  }, [posts, active])

  return (
    <div>
      <div className="utility-chips" role="tablist" aria-label="Filter articles by topic" style={{ marginBottom: '28px', justifyContent: 'center' }}>
        {CATEGORIES.map((cat) => {
          const isSelected = active === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActive(cat.id)}
              className={`utility-chip${isSelected ? ' is-active' : ''}`}
            >
              <span>{cat.label}</span>
              <span style={{ opacity: 0.72, fontVariantNumeric: 'tabular-nums' }}>({counts[cat.id]})</span>
            </button>
          )
        })}
      </div>

      <GuideCards posts={filtered} />
    </div>
  )
}
