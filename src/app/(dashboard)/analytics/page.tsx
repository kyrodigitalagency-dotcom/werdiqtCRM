'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'

interface AnalyticsData {
  charts: {
    articlesPerDay: { date: string; count: number }[]
    marketsPerDay: { date: string; generated: number; approved: number; rejected: number }[]
    categoryBreakdown: { category: string; count: number }[]
    confidenceDistribution: { range: string; count: number }[]
    approvalRate: number
  }
  stats: {
    pendingApproval: number
    avgConfidence: number
  }
}

const COLORS = ['#7c3aed', '#a855f7', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

const tooltipStyle = {
  background: '#1a1a1a',
  border: '1px solid #2a2a2a',
  borderRadius: 8,
  fontSize: '0.78rem',
  color: '#f4f4f5',
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/analytics')
      const d = await res.json()
      setData(d)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  if (loading || !data) {
    return (
      <div style={{ padding: '32px 40px' }}>
        <div style={{ marginBottom: 28 }}>
          <div className="skeleton" style={{ height: 32, width: 200, marginBottom: 8 }} />
          <div className="skeleton" style={{ height: 16, width: 300 }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 280, borderRadius: 14 }} />
          ))}
        </div>
      </div>
    )
  }

  const { charts } = data
  const last30 = charts.articlesPerDay.slice(-14) // show last 14 days for readability

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1400 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f4f4f5', letterSpacing: '-0.02em', margin: 0 }}>
          Analytics
        </h1>
        <p style={{ color: '#71717a', marginTop: 6, fontSize: '0.875rem' }}>
          30-day performance overview · Approval rate: <span style={{ color: '#10b981', fontWeight: 600 }}>{charts.approvalRate}%</span>
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

        {/* Articles per day */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f4f4f5', margin: '0 0 20px 0' }}>
            Articles Imported (Last 14 Days)
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={last30} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f1f1f" />
              <XAxis dataKey="date" tick={{ fill: '#52525b', fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fill: '#52525b', fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Articles" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Markets per day */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f4f4f5', margin: '0 0 20px 0' }}>
            Markets Generated vs Approved (14 Days)
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={charts.marketsPerDay.slice(-14)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f1f1f" />
              <XAxis dataKey="date" tick={{ fill: '#52525b', fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fill: '#52525b', fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '0.75rem', color: '#71717a' }} />
              <Line type="monotone" dataKey="generated" stroke="#7c3aed" strokeWidth={2} dot={false} name="Generated" />
              <Line type="monotone" dataKey="approved" stroke="#10b981" strokeWidth={2} dot={false} name="Approved" />
              <Line type="monotone" dataKey="rejected" stroke="#ef4444" strokeWidth={2} dot={false} name="Rejected" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Category Breakdown */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f4f4f5', margin: '0 0 20px 0' }}>
            Category Distribution
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie
                  data={charts.categoryBreakdown}
                  dataKey="count"
                  nameKey="category"
                  cx="50%" cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={2}
                >
                  {charts.categoryBreakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1 }}>
              {charts.categoryBreakdown.slice(0, 7).map((cat, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i % COLORS.length], flexShrink: 0 }} />
                  <span style={{ fontSize: '0.78rem', color: '#a1a1aa', flex: 1 }}>{cat.category}</span>
                  <span style={{ fontSize: '0.78rem', color: '#71717a' }}>{cat.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Confidence Distribution */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f4f4f5', margin: '0 0 20px 0' }}>
            AI Confidence Distribution
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={charts.confidenceDistribution} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f1f1f" />
              <XAxis dataKey="range" tick={{ fill: '#52525b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#52525b', fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Markets">
                {charts.confidenceDistribution.map((entry, i) => {
                  const colors = ['#ef4444', '#f59e0b', '#f59e0b', '#10b981', '#10b981']
                  return <Cell key={i} fill={colors[i]} />
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>
    </div>
  )
}
