import { useState } from 'react'
import { Card, SectionLabel, GoldButton, StyledInput, StyledSelect, Pill } from './UI'
import { C, CATEGORIES_EXPENSE, PAYMENT_MODES, MONTHS, fmtK } from '../constants'
import { predictExpense } from '../api'

export default function PredictionPanel({ forecasts = [] }) {
  const [form, setForm] = useState({
    category: 'Food',
    amount: '',
    month: 'January',
    payment_mode: 'UPI',
  })
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setResult(null); setError('') }

  const analyse = async () => {
    const amt = parseFloat(form.amount)
    if (isNaN(amt) || amt <= 0) { setError('Please enter a valid amount'); return }
    setLoading(true)
    try {
      const data = await predictExpense({ ...form, amount: amt })
      setResult(data)
    } catch {
      setError('Prediction failed. Is the backend running?')
    }
    setLoading(false)
  }

  const statusColor = result
    ? result.status === 'HIGH'   ? C.rose
    : result.status === 'LOW'    ? C.teal
    : C.success
    : C.muted

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Input Card */}
      <Card glow>
        <SectionLabel>AI Expense Predictor — Real-time Analysis</SectionLabel>
        <p style={{ color: C.muted, fontSize: 13, margin: '0 0 16px', lineHeight: 1.6 }}>
          Type any amount to instantly compare against your historical spending patterns.
          The ML model (Random Forest + Linear Regression ensemble) analyses your data.
        </p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
          <div style={{ flex: '1 1 140px' }}>
            <p style={{ fontSize: 10, color: C.muted, margin: '0 0 5px', letterSpacing: 2, textTransform: 'uppercase' }}>Category</p>
            <StyledSelect value={form.category} onChange={(e) => set('category', e.target.value)} style={{ width: '100%' }}>
              {CATEGORIES_EXPENSE.map((c) => <option key={c}>{c}</option>)}
            </StyledSelect>
          </div>
          <div style={{ flex: '1 1 140px' }}>
            <p style={{ fontSize: 10, color: C.muted, margin: '0 0 5px', letterSpacing: 2, textTransform: 'uppercase' }}>Month</p>
            <StyledSelect value={form.month} onChange={(e) => set('month', e.target.value)} style={{ width: '100%' }}>
              {MONTHS.map((m) => <option key={m}>{m}</option>)}
            </StyledSelect>
          </div>
          <div style={{ flex: '1 1 140px' }}>
            <p style={{ fontSize: 10, color: C.muted, margin: '0 0 5px', letterSpacing: 2, textTransform: 'uppercase' }}>Payment Mode</p>
            <StyledSelect value={form.payment_mode} onChange={(e) => set('payment_mode', e.target.value)} style={{ width: '100%' }}>
              {PAYMENT_MODES.map((p) => <option key={p}>{p}</option>)}
            </StyledSelect>
          </div>
          <div style={{ flex: '1 1 160px' }}>
            <p style={{ fontSize: 10, color: C.muted, margin: '0 0 5px', letterSpacing: 2, textTransform: 'uppercase' }}>Amount (₹)</p>
            <StyledInput
              type="number"
              placeholder="e.g. 2500"
              value={form.amount}
              onChange={(e) => set('amount', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && analyse()}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <GoldButton onClick={analyse} style={{ padding: '8px 24px', whiteSpace: 'nowrap' }}>
              {loading ? 'Analysing…' : 'Analyse ↗'}
            </GoldButton>
          </div>
        </div>

        {error && <p style={{ color: C.rose, fontSize: 12, margin: 0 }}>{error}</p>}

        {/* Result */}
        {result && (
          <div style={{
            background: C.surface, borderRadius: 12, padding: 18,
            border: `1px solid ${statusColor}44`,
            animation: 'fadeIn 0.3s ease',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span style={{ fontSize: 13, color: C.text, fontWeight: 600 }}>Analysis Result — {result.category}</span>
              <Pill label={result.status} color={statusColor} />
            </div>

            {/* Main metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px,1fr))', gap: 12, marginBottom: 14 }}>
              {[
                { label: 'Your Input',       val: fmtK(result.input_amount),   color: C.text       },
                { label: 'Typical Mean',      val: fmtK(result.typical_mean),   color: C.muted      },
                { label: 'RF Prediction',     val: fmtK(result.rf_prediction),  color: C.violet     },
                { label: 'LR Prediction',     val: fmtK(result.lr_prediction),  color: C.sky        },
                { label: '% of Average',      val: `${result.pct_of_avg}%`,     color: statusColor  },
                { label: 'Z-Score',           val: result.zscore,               color: Math.abs(result.zscore) > 1.5 ? C.rose : C.success },
              ].map(({ label, val, color }) => (
                <div key={label} style={{ textAlign: 'center', padding: '10px 8px', background: C.card, borderRadius: 10 }}>
                  <p style={{ fontSize: 9, color: C.muted, margin: '0 0 5px', letterSpacing: 2, textTransform: 'uppercase' }}>{label}</p>
                  <p style={{ fontSize: 17, fontWeight: 700, color, margin: 0, fontFamily: "'Playfair Display', serif" }}>{val}</p>
                </div>
              ))}
            </div>

            {/* Range bar */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ fontSize: 10, color: C.muted }}>Min: {fmtK(result.typical_min)}</span>
                <span style={{ fontSize: 10, color: statusColor, fontWeight: 600 }}>{result.pct_of_avg}% of avg</span>
                <span style={{ fontSize: 10, color: C.muted }}>Max: {fmtK(result.typical_max)}</span>
              </div>
              <div style={{ height: 8, borderRadius: 4, background: C.border, position: 'relative' }}>
                <div style={{
                  position: 'absolute', height: '100%',
                  width: `${Math.min((result.input_amount / result.typical_max) * 100, 100)}%`,
                  borderRadius: 4,
                  background: `linear-gradient(90deg, ${C.teal}, ${statusColor})`,
                  transition: 'width 0.8s ease',
                }} />
              </div>
            </div>

            {/* Message */}
            <p style={{ fontSize: 13, color: C.text, margin: '0 0 8px', lineHeight: 1.6, padding: '10px 12px', background: `${statusColor}10`, borderRadius: 8, borderLeft: `3px solid ${statusColor}` }}>
              {result.message}
            </p>

            {result.anomaly && (
              <div style={{ padding: '8px 12px', borderRadius: 8, background: `${C.rose}12`, border: `1px solid ${C.rose}33` }}>
                <p style={{ color: C.rose, fontSize: 12, margin: 0 }}>
                  ⚠ Anomaly detected by Isolation Forest — this transaction is {Math.abs(result.zscore)}σ from your {result.category} average.
                </p>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Forecasts Table */}
      {forecasts.length > 0 && (
        <Card>
          <SectionLabel>Category Forecasts — Next Month (ML Predicted)</SectionLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 8 }}>
            {forecasts.map((f) => (
              <div key={f.category} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 4px', borderBottom: `1px solid ${C.border}`,
              }}>
                <span style={{ fontSize: 13, color: C.text, minWidth: 110 }}>{f.category}</span>
                <div style={{ flex: 1, margin: '0 16px' }}>
                  <div style={{ height: 4, borderRadius: 2, background: C.border, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${Math.min((f.forecast / Math.max(...forecasts.map(x=>x.high))) * 100, 100)}%`,
                      background: `linear-gradient(90deg, ${C.teal}, ${C.gold})`,
                      borderRadius: 2,
                    }} />
                  </div>
                </div>
                <div style={{ textAlign: 'right', minWidth: 160 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: C.gold, fontFamily: "'DM Mono', monospace" }}>
                    {fmtK(f.forecast)}
                  </span>
                  <span style={{ fontSize: 10, color: C.muted, marginLeft: 8 }}>
                    {fmtK(f.low)} – {fmtK(f.high)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
