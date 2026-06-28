'use client'

import { useState } from 'react'

interface SettingSection {
  title: string
  description: string
  children: React.ReactNode
}

export default function SettingsPage() {
  const [pollInterval, setPollInterval] = useState('60')
  const [minConf, setMinConf] = useState('75')
  const [saving, setSaving] = useState(false)
  const [pipelineResult, setPipelineResult] = useState<string | null>(null)
  const [generatingResult, setGeneratingResult] = useState<string | null>(null)

  const triggerPipeline = async () => {
    setSaving(true)
    setPipelineResult(null)
    try {
      const res = await fetch('/api/jobs/ingest', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        setPipelineResult(`✅ Pipeline complete: ${data.articlesIngested} articles, ${data.marketsGenerated} markets, ${data.duplicatesSkipped} duplicates skipped`)
      } else {
        setPipelineResult(`❌ Pipeline failed: ${data.errors?.join(', ')}`)
      }
    } finally {
      setSaving(false)
    }
  }

  const triggerGenerate = async () => {
    setGeneratingResult('Running AI generation...')
    try {
      const res = await fetch('/api/jobs/generate', { method: 'POST' })
      const data = await res.json()
      setGeneratingResult(`✅ Generated ${data.marketsGenerated || 0} markets from pending articles`)
    } catch {
      setGeneratingResult('❌ Generation failed')
    }
  }

  const RSS_FEEDS = [
    { name: 'CNN Politics', url: 'https://rss.app/feeds/0xirp6MvR29pV2rO.xml', category: 'Politics' },
    { name: 'General News', url: 'https://rss.app/feeds/W0aId82ygNMpdJA2.xml', category: 'General' },
    { name: 'Sports', url: 'https://rss.app/feeds/OUMG5aZLnKEBvBID.xml', category: 'Sports' },
    { name: 'Business', url: 'https://rss.app/feeds/pAi3kYkKzrMr4xTn.xml', category: 'Business' },
    { name: 'CNN World News', url: 'https://rss.app/feeds/7mzWaxlB7uICnHlt.xml', category: 'World' },
  ]

  return (
    <div style={{ padding: '32px 40px', maxWidth: 900 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f4f4f5', letterSpacing: '-0.02em', margin: 0 }}>
          Settings
        </h1>
        <p style={{ color: '#71717a', marginTop: 6, fontSize: '0.875rem' }}>
          Configure pipeline, AI quality filters, and data sources
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Manual Controls */}
        <SettingCard title="Manual Pipeline Controls" description="Trigger ingestion and AI generation manually">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid #1f1f1f' }}>
              <div>
                <div style={{ fontSize: '0.875rem', color: '#f4f4f5', fontWeight: 500 }}>Run Full Pipeline</div>
                <div style={{ fontSize: '0.775rem', color: '#71717a', marginTop: 2 }}>Import all RSS + NewsAPI sources, deduplicate, and run AI analysis</div>
                {pipelineResult && <div style={{ fontSize: '0.775rem', color: '#a1a1aa', marginTop: 6 }}>{pipelineResult}</div>}
              </div>
              <button className="btn-purple" onClick={triggerPipeline} disabled={saving} style={{ flexShrink: 0 }}>
                {saving ? '⏳ Running...' : '▶ Run Now'}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0' }}>
              <div>
                <div style={{ fontSize: '0.875rem', color: '#f4f4f5', fontWeight: 500 }}>Generate Markets Only</div>
                <div style={{ fontSize: '0.775rem', color: '#71717a', marginTop: 2 }}>Run AI analysis on existing unprocessed articles</div>
                {generatingResult && <div style={{ fontSize: '0.775rem', color: '#a1a1aa', marginTop: 6 }}>{generatingResult}</div>}
              </div>
              <button className="btn-ghost" onClick={triggerGenerate} style={{ flexShrink: 0, fontSize: '0.85rem' }}>
                🤖 Generate
              </button>
            </div>
          </div>
        </SettingCard>

        {/* Pipeline Config */}
        <SettingCard title="Pipeline Configuration" description="Automated polling and quality settings">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <SettingRow
              label="Polling Interval"
              description="How often the pipeline automatically runs"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  className="input"
                  type="number"
                  value={pollInterval}
                  onChange={(e) => setPollInterval(e.target.value)}
                  style={{ width: 80 }}
                />
                <span style={{ fontSize: '0.8rem', color: '#71717a' }}>minutes</span>
              </div>
            </SettingRow>

            <SettingRow
              label="Minimum AI Confidence"
              description="Markets below this threshold are auto-rejected"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  className="input"
                  type="number"
                  value={minConf}
                  onChange={(e) => setMinConf(e.target.value)}
                  min="0" max="100"
                  style={{ width: 80 }}
                />
                <span style={{ fontSize: '0.8rem', color: '#71717a' }}>%</span>
              </div>
            </SettingRow>
          </div>
        </SettingCard>

        {/* RSS Feeds */}
        <SettingCard title="RSS Feed Sources" description="Active news feeds being monitored">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {RSS_FEEDS.map((feed) => (
              <div
                key={feed.url}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
                  background: 'rgba(255,255,255,0.02)', border: '1px solid #1f1f1f',
                  borderRadius: 8,
                }}
              >
                <div
                  style={{
                    width: 8, height: 8, borderRadius: '50%', background: '#10b981', flexShrink: 0,
                    boxShadow: '0 0 8px rgba(16,185,129,0.4)',
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.85rem', color: '#f4f4f5', fontWeight: 500 }}>{feed.name}</div>
                  <div style={{ fontSize: '0.72rem', color: '#52525b', marginTop: 2 }}>{feed.url}</div>
                </div>
                <span className="badge badge-purple">{feed.category}</span>
              </div>
            ))}
          </div>
        </SettingCard>

        {/* API Keys Info */}
        <SettingCard title="API Configuration" description="Credentials configured in .env.local">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'DeepSeek API (via NVIDIA)', key: 'DEEPSEEK_API_KEY', status: 'connected' },
              { label: 'NewsAPI', key: 'NEWSAPI_KEY', status: 'connected' },
              { label: 'PostgreSQL', key: 'DATABASE_URL', status: 'connected' },
            ].map((api) => (
              <div key={api.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #1a1a1a' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', color: '#f4f4f5' }}>{api.label}</div>
                  <div style={{ fontSize: '0.72rem', color: '#52525b', fontFamily: 'monospace', marginTop: 2 }}>{api.key}</div>
                </div>
                <span className="badge badge-approved">● Connected</span>
              </div>
            ))}
          </div>
        </SettingCard>

      </div>
    </div>
  )
}

function SettingCard({ title, description, children }: SettingSection) {
  return (
    <div className="glass-card" style={{ padding: '24px' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#f4f4f5', margin: 0 }}>{title}</h2>
        <p style={{ fontSize: '0.8rem', color: '#71717a', marginTop: 4 }}>{description}</p>
      </div>
      {children}
    </div>
  )
}

function SettingRow({ label, description, children }: { label: string; description: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #1a1a1a' }}>
      <div>
        <div style={{ fontSize: '0.875rem', color: '#f4f4f5', fontWeight: 500 }}>{label}</div>
        <div style={{ fontSize: '0.775rem', color: '#71717a', marginTop: 2 }}>{description}</div>
      </div>
      {children}
    </div>
  )
}
