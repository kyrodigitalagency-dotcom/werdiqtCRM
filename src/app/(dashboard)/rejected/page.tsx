'use client'

import { useState, useEffect, useCallback } from 'react'
import { formatDistanceToNow } from 'date-fns'

interface RejectedMarket {
  id: string
  title: string
  description: string
  category: string
  confidence: number
  rejectionReason: string | null
  createdAt: string
  article: { title: string; source: string }
}

export default function RejectedMarketsPage() {
  const [markets, setMarkets] = useState<RejectedMarket[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [unrejecting, setUnrejecting] = useState<string | null>(null)

  const fetchMarkets = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20', status: 'REJECTED', ...(search && { search }) })
      const res = await fetch(`/api/suggested?${params}`)
      const data = await res.json()
      setMarkets(data.markets || [])
      setTotal(data.total || 0)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { fetchMarkets() }, [fetchMarkets])

  const handleUnreject = async (id: string) => {
    setUnrejecting(id)
    try {
      await fetch(`/api/suggested/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'unreject' }),
      })
      await fetchMarkets()
    } finally {
      setUnrejecting(null)
    }
  }

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1400 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f4f4f5', letterSpacing: '-0.02em', margin: 0 }}>
          Rejected Markets
        </h1>
        <p style={{ color: '#71717a', marginTop: 6, fontSize: '0.875rem' }}>
          {total.toLocaleString()} rejected suggestions — restore any to pending for re-review
        </p>
      </div>

      <div style={{ position: 'relative', maxWidth: 400, marginBottom: 24 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#71717a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}>
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input className="input" placeholder="Search rejected markets..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }} style={{ paddingLeft: 32 }} />
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 80, borderRadius: 10 }} />
          ))}
        </div>
      ) : markets.length === 0 ? (
        <div className="glass-card" style={{ padding: '80px 40px', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>🎉</div>
          <p style={{ color: '#71717a', fontSize: '0.95rem' }}>No rejected markets. All suggestions are being reviewed.</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {markets.map((market) => (
              <div
                key={market.id}
                className="glass-card"
                style={{
                  padding: '16px 20px',
                  borderLeft: '3px solid #ef4444',
                  display: 'flex', alignItems: 'flex-start', gap: 16,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <span className="badge badge-rejected">REJECTED</span>
                    <span className="badge badge-purple">{market.category}</span>
                    <span style={{ fontSize: '0.72rem', color: '#52525b', marginLeft: 'auto' }}>
                      {formatDistanceToNow(new Date(market.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#f4f4f5', margin: '0 0 6px 0' }}>
                    {market.title}
                  </h3>
                  {market.rejectionReason && (
                    <p style={{ fontSize: '0.775rem', color: '#ef4444', margin: '0 0 4px 0', opacity: 0.8 }}>
                      ⚠️ {market.rejectionReason}
                    </p>
                  )}
                  <p style={{ fontSize: '0.75rem', color: '#52525b', margin: 0 }}>
                    From: {market.article?.source} · Confidence: {market.confidence}%
                  </p>
                </div>
                <button
                  className="btn-ghost"
                  style={{ fontSize: '0.78rem', padding: '6px 14px', flexShrink: 0 }}
                  onClick={() => handleUnreject(market.id)}
                  disabled={unrejecting === market.id}
                >
                  {unrejecting === market.id ? '...' : '↩ Restore'}
                </button>
              </div>
            ))}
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
