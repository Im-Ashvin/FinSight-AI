import { useState, useEffect } from 'react'
import { Card, SectionLabel, Spinner } from './UI'
import { C } from '../constants'
import { fetchAIAdvice } from '../api'

function AdviceCard({ icon, title, detail, action, priority, color }) {
  const [open, setOpen] = useState(false)
  const bg = priority === 'positive' ? `${C.success}10`
           : priority === 'high'     ? `${C.rose}10`
           : priority === 'medium'   ? `${C.amber}10`
           : `${C.teal}10`

  return (
    <div
      onClick={() => setOpen(o => !o)}
      style={{
        background: bg, border: `1px solid ${color}33`,
        borderLeft: `3px solid ${color}`, borderRadius: 12,
        padding: '14px 16px', cursor: 'pointer',
        transition: 'transform 0.15s, box-shadow 0.15s',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = `0 6px 20px ${color}22` }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)';    e.currentTarget.style.boxShadow = 'none' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flex: 1 }}>
          <span style={{ fontSize: 20, flexShrink: 0, marginTop: 1 }}>{icon}</span>
          <div>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color, lineHeight: 1.4 }}>{title}</p>
            {open && (
              <div style={{ marginTop: 8, animation: 'fadeIn 0.2s ease' }}>
                <p style={{ margin: '0 0 6px', fontSize: 12, color: C.text, lineHeight: 1.7 }}>{detail}</p>
                <p style={{ margin: 0, fontSize: 11, color: C.teal, fontStyle: 'italic' }}>→ {action}</p>
              </div>
            )}
          </div>
        </div>
        <span style={{ color: C.muted, fontSize: 12, marginLeft: 8, flexShrink: 0 }}>{open ? '▲' : '▼'}</span>
      </div>
    </div>
  )
}

export default function AIAdvisor() {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAIAdvice().then(setData).catch(console.error).finally(() => setLoading(false))
  }, [])

  if (loading) return <Card><Spinner /></Card>
  if (!data)   return null

  const priorityOrder = { high: 0, medium: 1, low: 2, positive: 3 }
  const sorted = [...(data.advice || [])].sort((a, b) =>
    (priorityOrder[a.priority] ?? 2) - (priorityOrder[b.priority] ?? 2)
  )

  const stats = data.stats || {}

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Summary banner */}
      <Card glow>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12, flexShrink: 0,
            background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24,
          }}>🤖</div>
          <div style={{ flex: 1 }}>
            <SectionLabel>AI Financial Advisor</SectionLabel>
            <p style={{ margin: '4px 0 12px', fontSize: 14, color: C.text, lineHeight: 1.7 }}>
              {data.summary}
            </p>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {[
                { label: 'Total Insights',  val: stats.total_advice  || 0, color: C.teal  },
                { label: 'High Priority',   val: stats.high_priority || 0, color: C.rose  },
                { label: 'Savings Rate',    val: `${stats.savings_rate || 0}%`, color: C.gold },
                { label: 'Months Analysed', val: stats.months_of_data || 0, color: C.violet },
              ].map(({ label, val, color }) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: 18, fontWeight: 700, color, margin: 0, fontFamily: "'Playfair Display', serif" }}>{val}</p>
                  <p style={{ fontSize: 9, color: C.muted, margin: 0, letterSpacing: 2, textTransform: 'uppercase' }}>{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Priority legend */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {[
          { label: 'High Priority',   color: C.rose,    count: sorted.filter(a=>a.priority==='high').length },
          { label: 'Medium Priority', color: C.amber,   count: sorted.filter(a=>a.priority==='medium').length },
          { label: 'Low Priority',    color: C.teal,    count: sorted.filter(a=>a.priority==='low').length },
          { label: 'Positive',        color: C.success, count: sorted.filter(a=>a.priority==='positive').length },
        ].filter(x => x.count > 0).map(({ label, color, count }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: color }} />
            <span style={{ fontSize: 11, color: C.muted }}>{label} ({count})</span>
          </div>
        ))}
      </div>

      {/* Advice cards — click to expand */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px,1fr))', gap: 12 }}>
        {sorted.map((a, i) => (
          <AdviceCard key={i} {...a} />
        ))}
      </div>

      <p style={{ fontSize: 11, color: C.muted, textAlign: 'center', margin: 0 }}>
        Click any card to expand the full recommendation and action step.
      </p>
    </div>
  )
}
