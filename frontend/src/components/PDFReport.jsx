import { useState, useEffect } from 'react'
import { Card, SectionLabel, GoldButton } from './UI'
import { C, MONTHS } from '../constants'
import { fetchReportMonths, downloadReport } from '../api'

export default function PDFReport() {
  const [months,      setMonths]      = useState([])
  const [selectedYear,  setSelectedYear]  = useState(null)
  const [selectedMonth, setSelectedMonth] = useState(null)
  const [generating,  setGenerating]  = useState(false)
  const [done,        setDone]        = useState(false)
  const [error,       setError]       = useState('')

  useEffect(() => {
    fetchReportMonths()
      .then(data => {
        setMonths(data)
        if (data.length > 0) {
          const last = data[data.length - 1]
          setSelectedYear(last.year)
          setSelectedMonth(last.month)
        }
      })
      .catch(() => setError('Could not load available months.'))
  }, [])

  const generate = () => {
    if (!selectedYear || !selectedMonth) return
    setGenerating(true)
    setDone(false)
    setError('')

    // Trigger download via anchor
    const url = downloadReport(selectedYear, selectedMonth)
    const a   = document.createElement('a')
    a.href    = url
    a.download = `finsight_report_${selectedMonth}_${selectedYear}.pdf`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    setTimeout(() => { setGenerating(false); setDone(true) }, 2000)
  }

  const years = [...new Set(months.map(m => m.year))].sort()
  const availableMonths = months.filter(m => m.year === selectedYear).map(m => m.month)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card glow>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 12, flexShrink: 0,
            background: `linear-gradient(135deg, ${C.violet}44, ${C.violet}22)`,
            border: `1px solid ${C.violet}44`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26,
          }}>📄</div>
          <div>
            <SectionLabel>AI Monthly PDF Report</SectionLabel>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: C.muted, lineHeight: 1.7 }}>
              Generate a professional, downloadable financial report with AI insights,
              expense charts, health score, category breakdown, top transactions,
              and personalised recommendations.
            </p>
          </div>
        </div>

        {/* Month selector */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: '0 0 120px' }}>
            <p style={{ fontSize: 10, color: C.muted, margin: '0 0 6px', letterSpacing: 2, textTransform: 'uppercase' }}>Year</p>
            <select value={selectedYear || ''} onChange={e => { setSelectedYear(+e.target.value); setSelectedMonth(null) }} style={{
              width: '100%', background: '#111318', border: '1px solid #1E2330', color: '#E8EAF0',
              borderRadius: 8, padding: '9px 12px', fontSize: 13, outline: 'none', cursor: 'pointer',
            }}>
              {years.map(y => <option key={y}>{y}</option>)}
            </select>
          </div>
          <div style={{ flex: '0 0 160px' }}>
            <p style={{ fontSize: 10, color: C.muted, margin: '0 0 6px', letterSpacing: 2, textTransform: 'uppercase' }}>Month</p>
            <select value={selectedMonth || ''} onChange={e => setSelectedMonth(e.target.value)} style={{
              width: '100%', background: '#111318', border: '1px solid #1E2330', color: '#E8EAF0',
              borderRadius: 8, padding: '9px 12px', fontSize: 13, outline: 'none', cursor: 'pointer',
            }}>
              <option value="">Select month</option>
              {availableMonths.map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
          <GoldButton
            onClick={generate}
            style={{ opacity: !selectedMonth || generating ? 0.6 : 1, padding: '9px 24px' }}
          >
            {generating ? '⏳ Generating…' : '⬇ Download PDF Report'}
          </GoldButton>
        </div>

        {done && (
          <div style={{ marginTop: 14, padding: '10px 14px', background: `${C.success}15`, border: `1px solid ${C.success}33`, borderRadius: 8 }}>
            <p style={{ color: C.success, fontSize: 13, margin: 0 }}>
              ✅ Report downloaded! Check your browser downloads folder.
            </p>
          </div>
        )}
        {error && (
          <div style={{ marginTop: 14, padding: '10px 14px', background: `${C.rose}15`, border: `1px solid ${C.rose}33`, borderRadius: 8 }}>
            <p style={{ color: C.rose, fontSize: 13, margin: 0 }}>⚠ {error}</p>
          </div>
        )}
      </Card>

      {/* What's included */}
      <Card>
        <SectionLabel>What's Included in the Report</SectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px,1fr))', gap: 12, marginTop: 14 }}>
          {[
            { icon: '📊', title: 'Monthly Summary',        desc: 'Income, expense, savings KPIs' },
            { icon: '🏆', title: 'Financial Health Score', desc: '6-factor scoring with breakdown' },
            { icon: '📈', title: 'Category Analysis',      desc: 'Bar chart + budget comparison' },
            { icon: '🤖', title: 'AI Insights',            desc: 'Smart recommendations & alerts' },
            { icon: '📋', title: 'Top 10 Transactions',    desc: 'Largest expenses of the month' },
            { icon: '💡', title: 'Improvement Tips',       desc: 'Personalised action steps' },
          ].map(({ icon, title, desc }) => (
            <div key={title} style={{
              display: 'flex', gap: 12, alignItems: 'flex-start',
              padding: '12px 14px', background: C.surface, borderRadius: 10,
            }}>
              <span style={{ fontSize: 20, flexShrink: 0 }}>{icon}</span>
              <div>
                <p style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: C.text }}>{title}</p>
                <p style={{ margin: 0, fontSize: 11, color: C.muted }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 16, padding: '10px 14px', background: `${C.amber}10`, border: `1px solid ${C.amber}33`, borderRadius: 8 }}>
          <p style={{ color: C.amber, fontSize: 12, margin: 0 }}>
            ℹ Requires <code>reportlab</code> and <code>matplotlib</code> — run <code>pip install reportlab matplotlib</code> in the backend.
          </p>
        </div>
      </Card>
    </div>
  )
}
