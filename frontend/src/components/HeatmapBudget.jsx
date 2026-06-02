import { useState } from 'react'
import { Card, SectionLabel } from './UI'
import { C, MONTHS, fmtK } from '../constants'
import { fetchHeatmap } from '../api'

// ── Daily Heatmap Calendar ────────────────────────────────────────────────
export function Heatmap({ initialYear = 2024, initialMonth = 6 }) {
  const [year,  setYear]  = useState(initialYear)
  const [month, setMonth] = useState(initialMonth)
  const [data,  setData]  = useState([])
  const [loading, setLoading] = useState(false)

  const load = async (y, m) => {
    setLoading(true)
    try {
      const d = await fetchHeatmap(y, m)
      setData(d)
    } catch {}
    setLoading(false)
  }

  // Load on mount
  useState(() => { load(year, month) }, [])

  const handleChange = (y, m) => {
    setYear(y); setMonth(m); load(y, m)
  }

  const max = Math.max(...data.map((d) => d.value), 1)

  const getColor = (v) => {
    const i = v / max
    if (i === 0)   return C.border
    if (i < 0.25)  return `${C.red}33`
    if (i < 0.50)  return `${C.red}66`
    if (i < 0.75)  return `${C.red}99`
    return C.red
  }

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <SectionLabel>Daily Spending Heatmap</SectionLabel>
        <div style={{ display: 'flex', gap: 8 }}>
          <select value={month} onChange={(e) => handleChange(year, +e.target.value)}
            style={{ background: C.surface, border: `1px solid ${C.border}`, color: C.text, borderRadius: 6, padding: '4px 8px', fontSize: 11, outline: 'none' }}>
            {MONTHS.map((m, i) => <option key={m} value={i+1}>{m.slice(0,3)}</option>)}
          </select>
          <select value={year} onChange={(e) => handleChange(+e.target.value, month)}
            style={{ background: C.surface, border: `1px solid ${C.border}`, color: C.text, borderRadius: 6, padding: '4px 8px', fontSize: 11, outline: 'none' }}>
            {[2024, 2025, 2026].map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
        {['S','M','T','W','T','F','S'].map((d, i) => (
          <div key={i} style={{ fontSize: 9, color: C.muted, textAlign: 'center', paddingBottom: 3 }}>{d}</div>
        ))}
        {loading
          ? Array.from({ length: 35 }).map((_, i) => (
              <div key={i} style={{ height: 26, borderRadius: 4, background: C.border, opacity: 0.5 }} />
            ))
          : data.map((d) => (
              <div key={d.day} title={`Day ${d.day}: ₹${d.value.toLocaleString('en-IN')}`}
                style={{ height: 26, borderRadius: 4, background: getColor(d.value), cursor: 'default', transition: 'transform 0.1s' }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.15)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              />
            ))
        }
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 12 }}>
        <span style={{ fontSize: 10, color: C.muted }}>Low</span>
        {[C.border, `${C.red}33`, `${C.red}66`, `${C.red}99`, C.red].map((bg, i) => (
          <div key={i} style={{ width: 14, height: 14, borderRadius: 3, background: bg }} />
        ))}
        <span style={{ fontSize: 10, color: C.muted }}>High</span>
      </div>
    </Card>
  )
}

// ── Budget Burn Rate ──────────────────────────────────────────────────────
export function BudgetTracker({ data }) {
  if (!data || data.length === 0) return null

  return (
    <Card>
      <SectionLabel>Budget Burn Rate — Current Month</SectionLabel>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0 40px', marginTop: 4 }}>
        {data.map((d) => {
          const color = d.status === 'over' ? C.rose : d.status === 'warning' ? C.amber : C.teal
          return (
            <div key={d.category} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color }} />
                  <span style={{ fontSize: 13, color: C.text }}>{d.category}</span>
                </div>
                <span style={{ fontSize: 11, color: C.muted, fontFamily: "'DM Mono', monospace" }}>
                  {fmtK(d.spent)} / {fmtK(d.budget)}
                </span>
              </div>
              <div style={{ height: 6, borderRadius: 3, background: C.border, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${Math.min(d.pct, 100)}%`,
                  borderRadius: 3,
                  background: `linear-gradient(90deg, ${color}88, ${color})`,
                  transition: 'width 0.8s ease',
                }} />
              </div>
              {d.status === 'over' && (
                <p style={{ fontSize: 10, color: C.rose, margin: '3px 0 0' }}>
                  ⚠ Over budget by {fmtK(d.spent - d.budget)}
                </p>
              )}
              {d.status === 'warning' && (
                <p style={{ fontSize: 10, color: C.amber, margin: '3px 0 0' }}>
                  {d.pct.toFixed(0)}% used — approaching limit
                </p>
              )}
            </div>
          )
        })}
      </div>
    </Card>
  )
}
