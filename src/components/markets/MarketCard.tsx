'use client'

import { useState } from 'react'
import { format } from 'date-fns'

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

interface MarketEditorModalProps {
  market: SuggestedMarket
  onClose: () => void
  onSave: (updates: Partial<SuggestedMarket>) => Promise<void>
}

export function MarketEditorModal({ market, onClose, onSave }: MarketEditorModalProps) {
  const [form, setForm] = useState({
    title: market.title,
    description: market.description,
    category: market.category,
    deadline: market.deadline ? market.deadline.split('T')[0] : '',
    resolutionSource: market.resolutionSource || '',
    resolutionCriteria: market.resolutionCriteria || '',
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave(form)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="glass-card"
        style={{ width: '100%', maxWidth: 640, maxHeight: '90vh', overflowY: 'auto', padding: 32 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f4f4f5', margin: 0 }}>
            ✏️ Edit Market
          </h2>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#71717a', cursor: 'pointer', padding: 4, fontSize: '1.2rem' }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Field label="Question (Title)">
            <input
              className="input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Will [X] happen by [date]?"
            />
          </Field>

          <Field label="Description">
            <textarea
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={4}
              style={{ resize: 'vertical' }}
            />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Field label="Category">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                style={{
                  background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 10,
                  color: '#f4f4f5', padding: '0.5rem 0.75rem', fontSize: '0.875rem',
                  outline: 'none', width: '100%',
                }}
              >
                {['Politics', 'Sports', 'Business', 'Technology', 'World', 'Science', 'Entertainment', 'Crypto', 'Gaming', 'General'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>

            <Field label="Deadline">
              <input
                className="input"
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Resolution Source">
            <input
              className="input"
              value={form.resolutionSource}
              onChange={(e) => setForm({ ...form, resolutionSource: e.target.value })}
              placeholder="e.g. AP News, ESPN, WHO"
            />
          </Field>

          <Field label="Resolution Criteria">
            <textarea
              className="input"
              value={form.resolutionCriteria}
              onChange={(e) => setForm({ ...form, resolutionCriteria: e.target.value })}
              rows={3}
              placeholder="Exact criteria for YES resolution..."
              style={{ resize: 'vertical' }}
            />
          </Field>
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 24, justifyContent: 'flex-end' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-purple" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ fontSize: '0.78rem', fontWeight: 500, color: '#a1a1aa', display: 'block', marginBottom: 6 }}>
        {label}
      </label>
      {children}
    </div>
  )
}

// ─── Market Card ─────────────────────────────

interface MarketCardProps {
  market: SuggestedMarket
  onApprove: (id: string) => Promise<void>
  onReject: (id: string) => Promise<void>
  onEdit: (market: SuggestedMarket) => void
  onDuplicate: (market: SuggestedMarket) => void
  onRegenerate: (articleId: string) => Promise<void>
}

export function MarketCard({ market, onApprove, onReject, onEdit, onDuplicate, onRegenerate }: MarketCardProps) {
  const [acting, setAct] = useState<string | null>(null)

  const handle = async (action: string, fn: () => Promise<void>) => {
    setAct(action)
    try { await fn() } finally { setAct(null) }
  }

  const confidenceColor =
    market.confidence >= 85 ? '#10b981' :
    market.confidence >= 70 ? '#f59e0b' : '#ef4444'

  const statusClass =
    market.status === 'PENDING' ? 'badge-pending' :
    market.status === 'APPROVED' ? 'badge-approved' :
    market.status === 'REJECTED' ? 'badge-rejected' : 'badge-edited'

  return (
    <div
      className="glass-card"
      style={{
        padding: '20px',
        borderLeft: `3px solid ${market.status === 'APPROVED' ? '#10b981' : market.status === 'REJECTED' ? '#ef4444' : '#7c3aed'}`,
        marginBottom: 12,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f4f4f5', margin: 0, flex: 1, lineHeight: 1.4 }}>
          {market.title}
        </h3>
        <span className={`badge ${statusClass}`}>{market.status}</span>
      </div>

      {/* Description */}
      <p style={{ fontSize: '0.8rem', color: '#71717a', margin: '0 0 14px 0', lineHeight: 1.5 }}>
        {market.description}
      </p>

      {/* Meta row */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
        <MetaChip icon="🏷️" label={market.category} />
        {market.deadline && (
          <MetaChip icon="📅" label={format(new Date(market.deadline), 'MMM d, yyyy')} />
        )}
        {market.resolutionSource && (
          <MetaChip icon="📌" label={market.resolutionSource} />
        )}
      </div>

      {/* Confidence */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: '0.72rem', color: '#71717a' }}>AI Confidence</span>
          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: confidenceColor }}>
            {market.confidence}%
          </span>
        </div>
        <div className="confidence-bar">
          <div
            className="confidence-bar-fill"
            style={{ width: `${market.confidence}%`, background: `linear-gradient(90deg, ${confidenceColor}88, ${confidenceColor})` }}
          />
        </div>
        {market.expectedPopularity > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
            <span style={{ fontSize: '0.72rem', color: '#71717a' }}>Expected Popularity</span>
            <span style={{ fontSize: '0.72rem', color: '#a855f7' }}>{market.expectedPopularity}%</span>
          </div>
        )}
      </div>

      {/* Reasoning */}
      {market.reasoning && (
        <details style={{ marginBottom: 14 }}>
          <summary style={{ fontSize: '0.75rem', color: '#52525b', cursor: 'pointer', userSelect: 'none' }}>
            AI Reasoning
          </summary>
          <p style={{ fontSize: '0.75rem', color: '#71717a', margin: '6px 0 0 0', lineHeight: 1.5 }}>
            {market.reasoning}
          </p>
        </details>
      )}

      {/* Rejection reason */}
      {market.rejectionReason && (
        <div style={{
          padding: '8px 12px', background: 'rgba(239,68,68,0.08)',
          border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6, marginBottom: 14,
          fontSize: '0.75rem', color: '#ef4444',
        }}>
          ⚠️ {market.rejectionReason}
        </div>
      )}

      {/* Actions */}
      {market.status === 'PENDING' || market.status === 'EDITED' ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn-green"
            onClick={() => handle('approve', () => onApprove(market.id))}
            disabled={!!acting}
          >
            {acting === 'approve' ? '...' : '✓ Approve'}
          </button>
          <button
            className="btn-red"
            onClick={() => handle('reject', () => onReject(market.id))}
            disabled={!!acting}
          >
            {acting === 'reject' ? '...' : '✗ Reject'}
          </button>
          <button className="btn-ghost" style={{ fontSize: '0.78rem', padding: '5px 10px' }} onClick={() => onEdit(market)}>
            ✏ Edit
          </button>
          <button className="btn-ghost" style={{ fontSize: '0.78rem', padding: '5px 10px' }} onClick={() => onDuplicate(market)}>
            ⧉ Duplicate
          </button>
          <button
            className="btn-ghost"
            style={{ fontSize: '0.78rem', padding: '5px 10px' }}
            onClick={() => handle('regen', () => onRegenerate(market.article?.url || ''))}
            disabled={!!acting}
          >
            🔄 Regenerate
          </button>
        </div>
      ) : null}
    </div>
  )
}

function MetaChip({ icon, label }: { icon: string; label: string }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '3px 8px', background: 'rgba(255,255,255,0.04)',
      border: '1px solid #2a2a2a', borderRadius: 6,
      fontSize: '0.72rem', color: '#a1a1aa',
    }}>
      {icon} {label}
    </span>
  )
}
