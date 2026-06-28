'use client'

import { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'

interface Market {
  id: string
  title: string
  description: string
  category: string
  deadline: string | null
  status: string
  resolutionSource: string | null
  publishedAt: string
  rules: string | null
}

export default function ApprovedMarketsPage() {
  const [markets, setMarkets] = useState<Market[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const fetchMarkets = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20', ...(search && { search }) })
      const res = await fetch(`/api/markets?${params}`)
      const data = await res.json()
      setMarkets(data.markets || [])
      setTotal(data.total || 0)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { fetchMarkets() }, [fetchMarkets])

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1400 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f4f4f5', letterSpacing: '-0.02em', margin: 0 }}>
          Approved Markets
        </h1>
        <p style={{ color: '#71717a', marginTop: 6, fontSize: '0.875rem' }}>
          {total.toLocaleString()} published prediction markets
        </p>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', maxWidth: 400, marginBottom: 24 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#71717a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}>
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input className="input" placeholder="Search approved markets..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }} style={{ paddingLeft: 32 }} />
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 80, borderRadius: 10 }} />
          ))}
        </div>
      ) : markets.length === 0 ? (
        <div className="glass-card" style={{ padding: '80px 40px', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>✅</div>
          <p style={{ color: '#71717a', fontSize: '0.95rem' }}>No approved markets yet. Approve suggested markets to publish them here.</p>
        </div>
      ) : (
        <>
          {/* Table */}
          <div className="glass-card" style={{ overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1f1f1f' }}>
                  {['Question', 'Category', 'Deadline', 'Status', 'Published', 'Source'].map((h) => (
                    <th key={h} style={{
                      padding: '12px 16px', textAlign: 'left',
                      fontSize: '0.72rem', fontWeight: 600, color: '#52525b',
                      letterSpacing: '0.06em', textTransform: 'uppercase',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {markets.map((market, i) => (
                  <tr
                    key={market.id}
                    style={{
                      borderBottom: i < markets.length - 1 ? '1px solid #1a1a1a' : 'none',
                      transition: 'background 0.1s',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <td style={{ padding: '14px 16px', maxWidth: 340 }}>
                      <p style={{ fontSize: '0.85rem', color: '#f4f4f5', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {market.title}
                      </p>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className="badge badge-purple">{market.category}</span>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '0.8rem', color: '#71717a' }}>
                      {market.deadline ? format(new Date(market.deadline), 'MMM d, yyyy') : '—'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className="badge badge-approved">OPEN</span>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '0.8rem', color: '#71717a' }}>
                      {format(new Date(market.publishedAt), 'MMM d, h:mm a')}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '0.78rem', color: '#71717a' }}>
                      {market.resolutionSource || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {total > 20 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
              <button className="btn-ghost" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>← Previous</button>
              <span style={{ padding: '8px 16px', color: '#71717a', fontSize: '0.875rem' }}>Page {page} of {Math.ceil(total / 20)}</span>
              <button className="btn-ghost" onClick={() => setPage((p) => p + 1)} disabled={page >= Math.ceil(total / 20)}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
