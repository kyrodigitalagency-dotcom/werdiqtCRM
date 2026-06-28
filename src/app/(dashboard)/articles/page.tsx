'use client'

import { useState, useEffect, useCallback } from 'react'
import { formatDistanceToNow } from 'date-fns'

interface Article {
  id: string
  title: string
  summary: string
  source: string
  category: string | null
  url: string
  image: string | null
  importedAt: string
  publishedAt: string | null
  analysis: {
    importanceScore: number
    marketPotential: string
    category: string | null
  } | null
  _count: { suggestedMarkets: number }
}

const CATEGORIES = ['Politics', 'Sports', 'Business', 'Technology', 'World', 'Science', 'Entertainment', 'General']
const PERIODS = [
  { label: 'All Time', value: '' },
  { label: 'Today', value: 'today' },
  { label: 'This Week', value: 'week' },
]

export default function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [period, setPeriod] = useState('')
  const [generating, setGenerating] = useState<string | null>(null)

  const fetchArticles = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        ...(search && { search }),
        ...(category && { category }),
        ...(period && { period }),
      })
      const res = await fetch(`/api/articles?${params}`)
      const data = await res.json()
      setArticles(data.articles || [])
      setTotal(data.total || 0)
    } finally {
      setLoading(false)
    }
  }, [page, search, category, period])

  useEffect(() => {
    fetchArticles()
  }, [fetchArticles])

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setPage(1), 300)
    return () => clearTimeout(t)
  }, [search])

  const generateForArticle = async (articleId: string) => {
    setGenerating(articleId)
    try {
      await fetch(`/api/articles/${articleId}/generate`, { method: 'POST' })
      await fetchArticles()
    } finally {
      setGenerating(null)
    }
  }

  const potentialColor = (p: string | null) => {
    if (p === 'High') return { bg: 'rgba(16,185,129,0.12)', color: '#10b981' }
    if (p === 'Medium') return { bg: 'rgba(245,158,11,0.12)', color: '#f59e0b' }
    return { bg: 'rgba(239,68,68,0.1)', color: '#ef4444' }
  }

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1400 }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f4f4f5', letterSpacing: '-0.02em', margin: 0 }}>
          Articles
        </h1>
        <p style={{ color: '#71717a', marginTop: 6, fontSize: '0.875rem' }}>
          {total.toLocaleString()} articles ingested from all sources
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <svg
            width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#71717a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
          >
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            className="input"
            placeholder="Search articles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 32 }}
          />
        </div>

        {/* Category filter */}
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1) }}
          style={{
            background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 10,
            color: '#a1a1aa', padding: '0.5rem 0.75rem', fontSize: '0.875rem',
            outline: 'none', cursor: 'pointer',
          }}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        {/* Period filter */}
        <div style={{ display: 'flex', gap: 4 }}>
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => { setPeriod(p.value); setPage(1) }}
              style={{
                padding: '0.5rem 0.9rem',
                borderRadius: 8,
                border: '1px solid',
                borderColor: period === p.value ? '#7c3aed' : '#2a2a2a',
                background: period === p.value ? 'rgba(124,58,237,0.15)' : 'transparent',
                color: period === p.value ? '#a855f7' : '#71717a',
                fontSize: '0.8rem',
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="glass-card" style={{ padding: 20 }}>
              <div className="skeleton" style={{ height: 120, marginBottom: 12, borderRadius: 8 }} />
              <div className="skeleton" style={{ height: 14, width: '80%', marginBottom: 8 }} />
              <div className="skeleton" style={{ height: 12, width: '60%' }} />
            </div>
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div
          className="glass-card"
          style={{ padding: '80px 40px', textAlign: 'center' }}
        >
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>📰</div>
          <p style={{ color: '#71717a', fontSize: '0.95rem' }}>
            No articles found. Run the pipeline to import articles.
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {articles.map((article) => {
              const potential = article.analysis?.marketPotential || null
              const pColor = potentialColor(potential)
              return (
                <div key={article.id} className="glass-card glass-card-purple" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                  {/* Image */}
                  {article.image && (
                    <div
                      style={{
                        height: 120, background: `url(${article.image}) center/cover no-repeat`,
                        borderBottom: '1px solid #1f1f1f',
                      }}
                    />
                  )}
                  {!article.image && (
                    <div style={{
                      height: 80,
                      background: 'linear-gradient(135deg, #111 0%, #1a1a1a 100%)',
                      borderBottom: '1px solid #1f1f1f',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '2rem',
                    }}>
                      {categoryEmoji(article.category)}
                    </div>
                  )}

                  <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    {/* Badges */}
                    <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
                      {article.category && (
                        <span className="badge badge-purple">{article.category}</span>
                      )}
                      {potential && (
                        <span style={{
                          ...pColor, padding: '2px 8px', borderRadius: 999,
                          fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.05em',
                          textTransform: 'uppercase', border: '1px solid',
                          borderColor: pColor.color + '40',
                        }}>
                          {potential}
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 style={{
                      fontSize: '0.875rem', fontWeight: 600, color: '#f4f4f5',
                      margin: '0 0 8px 0', lineHeight: 1.4,
                      display: '-webkit-box', WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    }}>
                      {article.title}
                    </h3>

                    {/* Summary */}
                    {article.summary && (
                      <p style={{
                        fontSize: '0.775rem', color: '#71717a', margin: '0 0 12px 0', lineHeight: 1.5,
                        display: '-webkit-box', WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical', overflow: 'hidden',
                        flex: 1,
                      }}>
                        {article.summary}
                      </p>
                    )}

                    {/* Meta */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <span style={{ fontSize: '0.72rem', color: '#52525b' }}>
                        {article.source} · {formatDistanceToNow(new Date(article.importedAt), { addSuffix: true })}
                      </span>
                      {article.analysis && (
                        <span style={{ fontSize: '0.72rem', color: '#71717a' }}>
                          Score: <span style={{ color: '#a855f7' }}>{Math.round(article.analysis.importanceScore)}</span>
                        </span>
                      )}
                    </div>

                    {/* Markets badge */}
                    {article._count.suggestedMarkets > 0 && (
                      <div style={{
                        fontSize: '0.72rem', color: '#71717a', marginBottom: 12,
                        padding: '4px 8px', background: 'rgba(124,58,237,0.08)',
                        borderRadius: 6, border: '1px solid rgba(124,58,237,0.15)',
                      }}>
                        🤖 {article._count.suggestedMarkets} market{article._count.suggestedMarkets > 1 ? 's' : ''} generated
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 8 }}>
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-ghost"
                        style={{ flex: 1, textAlign: 'center', fontSize: '0.78rem', padding: '6px 10px' }}
                      >
                        Open Article
                      </a>
                      <button
                        className="btn-purple"
                        style={{ flex: 1, fontSize: '0.78rem', padding: '6px 10px' }}
                        onClick={() => generateForArticle(article.id)}
                        disabled={generating === article.id}
                      >
                        {generating === article.id ? '...' : '🤖 Generate'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pagination */}
          {total > 15 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 32 }}>
              <button
                className="btn-ghost"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                ← Previous
              </button>
              <span style={{ padding: '8px 16px', color: '#71717a', fontSize: '0.875rem' }}>
                Page {page} of {Math.ceil(total / 15)}
              </span>
              <button
                className="btn-ghost"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= Math.ceil(total / 15)}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function categoryEmoji(cat: string | null): string {
  const map: Record<string, string> = {
    Politics: '🏛️', Sports: '⚽', Business: '📈', Technology: '💻',
    World: '🌍', Science: '🔬', Entertainment: '🎬', General: '📰', Crypto: '₿',
  }
  return map[cat || ''] || '📰'
}
