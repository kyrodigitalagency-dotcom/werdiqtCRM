'use client'

import { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'

interface Stats {
  totalArticlesToday: number
  marketsGeneratedToday: number
  marketsApprovedToday: number
  marketsRejectedToday: number
  pendingApproval: number
  avgConfidence: number
  topCategories: { category: string; count: number }[]
}

interface Log {
  id: string
  type: string
  message: string
  createdAt: string
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [logs, setLogs] = useState<Log[]>([])
  const [loading, setLoading] = useState(true)
  const [triggering, setTriggering] = useState(false)
  const [lastRun, setLastRun] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics')
      const data = await res.json()
      setStats(data.stats)
      setLogs(data.recentLogs || [])
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000) // refresh every 30s
    return () => clearInterval(interval)
  }, [fetchData])

  const triggerPipeline = async () => {
    setTriggering(true)
    try {
      const res = await fetch('/api/jobs/ingest', { method: 'POST' })
      const data = await res.json()
      setLastRun(
        `✅ Imported ${data.articlesIngested || 0} articles, generated ${data.marketsGenerated || 0} markets`
      )
      await fetchData()
    } catch {
      setLastRun('❌ Pipeline failed')
    } finally {
      setTriggering(false)
    }
  }

  const statCards = [
    { label: "Today's Articles", value: stats?.totalArticlesToday ?? '—', icon: '📰', color: '#3b82f6' },
    { label: 'Markets Generated', value: stats?.marketsGeneratedToday ?? '—', icon: '🤖', color: '#a855f7' },
    { label: 'Markets Approved', value: stats?.marketsApprovedToday ?? '—', icon: '✅', color: '#10b981' },
    { label: 'Markets Rejected', value: stats?.marketsRejectedToday ?? '—', icon: '❌', color: '#ef4444' },
    { label: 'Pending Approval', value: stats?.pendingApproval ?? '—', icon: '⏳', color: '#f59e0b' },
    { label: 'Avg AI Confidence', value: stats ? `${stats.avgConfidence}%` : '—', icon: '🧠', color: '#8b5cf6' },
  ]

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1400 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f4f4f5', letterSpacing: '-0.02em', margin: 0 }}>
            Editorial Dashboard
          </h1>
          <p style={{ color: '#71717a', marginTop: 6, fontSize: '0.875rem' }}>
            {format(new Date(), "EEEE, MMMM d, yyyy 'at' h:mm a")}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {lastRun && (
            <span style={{ fontSize: '0.8rem', color: '#71717a', maxWidth: 280, textAlign: 'right' }}>
              {lastRun}
            </span>
          )}
          <button
            className="btn-purple"
            onClick={triggerPipeline}
            disabled={triggering}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px' }}
          >
            {triggering ? (
              <>
                <Spinner /> Running Pipeline...
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 3l14 9-14 9V3z" />
                </svg>
                Run Pipeline Now
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
        {statCards.map((card, i) => (
          <div
            key={i}
            className="glass-card stat-card-glow"
            style={{ padding: '20px 24px' }}
          >
            {loading ? (
              <div>
                <div className="skeleton" style={{ height: 12, width: '60%', marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 28, width: '40%' }} />
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{ fontSize: '0.8rem', color: '#71717a', fontWeight: 500 }}>{card.label}</span>
                  <span style={{ fontSize: '1.2rem' }}>{card.icon}</span>
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, color: card.color, letterSpacing: '-0.03em' }}>
                  {card.value}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Top Categories */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#f4f4f5', margin: '0 0 20px 0' }}>
            Top Categories Today
          </h2>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 28, marginBottom: 8, borderRadius: 6 }} />
            ))
          ) : stats?.topCategories.length === 0 ? (
            <EmptyState message="No articles imported yet" />
          ) : (
            stats?.topCategories.map((cat, i) => {
              const max = stats.topCategories[0]?.count || 1
              const pct = (cat.count / max) * 100
              return (
                <div key={i} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.85rem', color: '#a1a1aa' }}>{cat.category}</span>
                    <span style={{ fontSize: '0.8rem', color: '#71717a' }}>{cat.count}</span>
                  </div>
                  <div className="confidence-bar">
                    <div
                      className="confidence-bar-fill"
                      style={{ width: `${pct}%`, background: `linear-gradient(90deg, #7c3aed, #a855f7)` }}
                    />
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Activity Feed */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#f4f4f5', margin: '0 0 20px 0' }}>
            System Activity
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 320, overflowY: 'auto' }}>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton" style={{ height: 40, borderRadius: 6 }} />
              ))
            ) : logs.length === 0 ? (
              <EmptyState message="No activity yet. Run the pipeline." />
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid #1f1f1f',
                  }}
                >
                  <LogTypeDot type={log.type} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '0.78rem', color: '#a1a1aa', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.message}
                    </p>
                    <p style={{ fontSize: '0.68rem', color: '#52525b', margin: '2px 0 0 0' }}>
                      {format(new Date(log.createdAt), 'h:mm a')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function LogTypeDot({ type }: { type: string }) {
  const colors: Record<string, string> = {
    JOB_SUCCESS: '#10b981',
    JOB_FAILURE: '#ef4444',
    RSS_ERROR: '#ef4444',
    NEWSAPI_ERROR: '#ef4444',
    AI_ERROR: '#ef4444',
    MARKET_APPROVED: '#10b981',
    MARKET_REJECTED: '#f59e0b',
    DUPLICATE_DETECTED: '#f59e0b',
    MARKET_PUBLISHED: '#a855f7',
    INFO: '#3b82f6',
  }
  return (
    <div
      style={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: colors[type] || '#52525b',
        marginTop: 5,
        flexShrink: 0,
      }}
    />
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '32px 0', color: '#52525b', fontSize: '0.85rem' }}>
      {message}
    </div>
  )
}

function Spinner() {
  return (
    <svg
      width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
      style={{ animation: 'spin 1s linear infinite' }}
    >
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  )
}
