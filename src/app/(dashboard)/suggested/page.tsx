'use client'

import { useState, useEffect, useCallback } from 'react'
import { MarketCard, MarketEditorModal } from '@/components/markets/MarketCard'

interface SuggestedMarket {
  id: string
  title: string
  description: string
  category: string
  deadline: string | null
  resolutionCriteria: string | null
  resolutionSource: string | null
  confidence: number
  expectedPopularity: number
  reasoning: string | null
  status: string
  rejectionReason: string | null
  article: { title: string; source: string; url: string; image: string | null }
}

const STATUS_FILTERS = [
  { label: 'Pending', value: 'PENDING' },
  { label: 'Edited', value: 'EDITED' },
  { label: 'All', value: '' },
]

const CATEGORIES = ['Politics', 'Sports', 'Business', 'Technology', 'World', 'Science', 'Entertainment', 'Crypto', 'Gaming']

export default function SuggestedMarketsPage() {
  const [markets, setMarkets] = useState<SuggestedMarket[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('PENDING')
  const [category, setCategory] = useState('')
  const [editingMarket, setEditingMarket] = useState<SuggestedMarket | null>(null)
  const [minConfidence, setMinConfidence] = useState(0)

  const fetchMarkets = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        ...(search && { search }),
        ...(status && { status }),
        ...(category && { category }),
        ...(minConfidence > 0 && { minConfidence: String(minConfidence) }),
      })
      const res = await fetch(`/api/suggested?${params}`)
      const data = await res.json()
      setMarkets(data.markets || [])
      setTotal(data.total || 0)
    } finally {
      setLoading(false)
    }
  }, [page, search, status, category, minConfidence])

  useEffect(() => { fetchMarkets() }, [fetchMarkets])

  const handleApprove = async (id: string) => {
    await fetch(`/api/suggested/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'approve' }),
    })
    await fetchMarkets()
  }

  const handleReject = async (id: string) => {
    const reason = window.prompt('Rejection reason (optional):') || undefined
    await fetch(`/api/suggested/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reject', reason }),
    })
    await fetchMarkets()
  }

  const handleEdit = (market: SuggestedMarket) => {
    setEditingMarket(market)
  }

  const handleSaveEdit = async (updates: Partial<SuggestedMarket>) => {
    if (!editingMarket) return
    await fetch(`/api/suggested/${editingMarket.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'edit', updates }),
    })
    await fetchMarkets()
  }

  const handleDuplicate = async (market: SuggestedMarket) => {
    // Approve original and create copy as PENDING
    await fetch(`/api/suggested/${market.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'approve' }),
    })
    await fetchMarkets()
  }

  const handleRegenerate = async (articleUrl: string) => {
    if (!articleUrl) return
    // Find article by URL and trigger generation
    const res = await fetch(`/api/articles?search=${encodeURIComponent(articleUrl)}&limit=1`)
    const data = await res.json()
    if (data.articles?.[0]) {
      await fetch(`/api/articles/${data.articles[0].id}/generate`, { method: 'POST' })
      await fetchMarkets()
    }
  }

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1400 }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f4f4f5', letterSpacing: '-0.02em', margin: 0 }}>
          Suggested Markets
        </h1>
        <p style={{ color: '#71717a', marginTop: 6, fontSize: '0.875rem' }}>
          {total.toLocaleString()} markets · Review, edit, approve or reject AI-generated prediction markets
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#71717a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}>
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            className="input"
            placeholder="Search markets..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            style={{ paddingLeft: 32 }}
          />
        </div>

        {/* Status filter */}
        <div style={{ display: 'flex', gap: 4 }}>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => { setStatus(f.value); setPage(1) }}
              style={{
                padding: '0.5rem 0.9rem', borderRadius: 8, border: '1px solid',
                borderColor: status === f.value ? '#7c3aed' : '#2a2a2a',
                background: status === f.value ? 'rgba(124,58,237,0.15)' : 'transparent',
                color: status === f.value ? '#a855f7' : '#71717a',
                fontSize: '0.8rem', cursor: 'pointer', transition: 'all 0.15s',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Category filter */}
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1) }}
          style={{
            background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 10,
            color: '#a1a1aa', padding: '0.5rem 0.75rem', fontSize: '0.875rem', outline: 'none', cursor: 'pointer',
          }}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        {/* Confidence filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.78rem', color: '#71717a', whiteSpace: 'nowrap' }}>Min Conf: {minConfidence}%</span>
          <input
            type="range" min="0" max="95" step="5"
            value={minConfidence}
            onChange={(e) => { setMinConfidence(Number(e.target.value)); setPage(1) }}
            style={{ width: 80, accentColor: '#7c3aed' }}
          />
        </div>
      </div>

      {/* Markets List */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card" style={{ padding: 20 }}>
              <div className="skeleton" style={{ height: 16, width: '90%', marginBottom: 10 }} />
              <div className="skeleton" style={{ height: 12, width: '70%', marginBottom: 8 }} />
              <div className="skeleton" style={{ height: 4, marginBottom: 16 }} />
              <div style={{ display: 'flex', gap: 8 }}>
                <div className="skeleton" style={{ height: 32, width: 80, borderRadius: 8 }} />
                <div className="skeleton" style={{ height: 32, width: 80, borderRadius: 8 }} />
              </div>
            </div>
          ))}
        </div>
      ) : markets.length === 0 ? (
        <div className="glass-card" style={{ padding: '80px 40px', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>🤖</div>
          <p style={{ color: '#71717a', fontSize: '0.95rem' }}>
            {status === 'PENDING' ? 'No pending markets. Import articles and run the AI pipeline.' : 'No markets found with these filters.'}
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {markets.map((market) => (
              <MarketCard
                key={market.id}
                market={market}
                onApprove={handleApprove}
                onReject={handleReject}
                onEdit={handleEdit}
                onDuplicate={handleDuplicate}
                onRegenerate={handleRegenerate}
              />
            ))}
          </div>

          {/* Pagination */}
          {total > 20 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 32 }}>
              <button className="btn-ghost" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                ← Previous
              </button>
              <span style={{ padding: '8px 16px', color: '#71717a', fontSize: '0.875rem' }}>
                Page {page} of {Math.ceil(total / 20)}
              </span>
              <button className="btn-ghost" onClick={() => setPage((p) => p + 1)} disabled={page >= Math.ceil(total / 20)}>
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {/* Editor Modal */}
      {editingMarket && (
        <MarketEditorModal
          market={editingMarket}
          onClose={() => setEditingMarket(null)}
          onSave={handleSaveEdit}
        />
      )}
    </div>
  )
}
