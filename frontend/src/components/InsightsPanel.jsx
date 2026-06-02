import { Card, SectionLabel } from './UI'
import { C } from '../constants'

export default function InsightsPanel({ insights = [] }) {
  if (!insights.length) return null
  return (
    <Card>
      <SectionLabel>AI Insights — Powered by Your Data</SectionLabel>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginTop: 8 }}>
        {insights.map((ins, i) => (
          <div key={i} style={{
            background: C.surface,
            border: `1px solid ${ins.color}33`,
            borderLeft: `3px solid ${ins.color}`,
            borderRadius: 12,
            padding: '14px 16px',
            transition: 'transform 0.15s, box-shadow 0.15s',
            cursor: 'default',
          }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 24px ${ins.color}22` }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}
          >
            <p style={{ margin: '0 0 6px', fontSize: 20 }}>{ins.icon}</p>
            <p style={{ margin: '0 0 5px', fontSize: 13, fontWeight: 600, color: ins.color }}>{ins.title}</p>
            <p style={{ margin: 0, fontSize: 12, color: C.muted, lineHeight: 1.6 }}>{ins.body}</p>
          </div>
        ))}
      </div>
    </Card>
  )
}
