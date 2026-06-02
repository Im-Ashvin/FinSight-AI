import { useState, useEffect } from 'react'
import { C, fmtK, CATEGORY_COLORS } from './constants'
import {
  fetchMonthly, fetchCategories, fetchBudget, fetchRecent,
  fetchInsights, fetchPaymentModes, fetchLocations, fetchTrajectory, fetchForecasts,
} from './api'

import { Card, SectionLabel, Pill } from './components/UI'
import KPICards          from './components/KPICards'
import {
  CashFlowChart, CategoryDonut, MonthlyBarChart,
  SpendingRadar, SavingsTrajectory, PaymentModeChart, LocationChart,
} from './components/Charts'
import { Heatmap, BudgetTracker } from './components/HeatmapBudget'
import PredictionPanel   from './components/PredictionPanel'
import Transactions      from './components/Transactions'
import InsightsPanel     from './components/InsightsPanel'
import AuthPage          from './components/AuthPage'

import AIAdvisor         from './components/AIAdvisor'

import Chatbot           from './components/Chatbot'
import OCRScanner        from './components/OCRScanner'
import PDFReport         from './components/PDFReport'

// ── Tabs config ────────────────────────────────────────────────────────────
const TABS = [
  { id: 'overview',      label: 'Overview',    icon: '◈' },
  { id: 'analytics',     label: 'Analytics',   icon: '📊' },
  { id: 'predict',       label: 'Predict',     icon: '🔮' },
  { id: 'advisor',       label: 'AI Advisor',  icon: '🤖' },

  { id: 'ocr',           label: 'Scan Bill',   icon: '📸' },
  { id: 'report',        label: 'PDF Report',  icon: '📄' },
  { id: 'transactions',  label: 'Transactions',icon: '📋' },
]

// ── Recent transactions mini list ─────────────────────────────────────────
function RecentList({ data }) {
  if (!data.length) return null
  return (
    <Card>
      <SectionLabel>Recent Transactions</SectionLabel>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8 }}>
        {data.map((t, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.border}`,
            transition: 'background 0.15s',
          }}
            onMouseEnter={e => e.currentTarget.style.background = C.surface}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: `${CATEGORY_COLORS[t.category] || C.muted}22`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <div style={{ width: 10, height: 10, borderRadius: 3, background: CATEGORY_COLORS[t.category] || C.muted }} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 13, color: C.text, fontWeight: 500 }}>{t.category}</p>
                <p style={{ margin: 0, fontSize: 10, color: C.muted }}>{t.date} · {t.location} · {t.payment_mode}</p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{
                margin: 0, fontSize: 14, fontWeight: 700,
                fontFamily: "'DM Mono', monospace",
                color: t.expense_type === 'Income' ? C.teal : t.expense_type === 'Savings' ? C.gold : C.text,
              }}>
                {t.expense_type === 'Income' ? '+' : ''}{fmtK(t.amount)}
              </p>
              <Pill
                label={t.expense_type}
                color={t.expense_type === 'Income' ? C.teal : t.expense_type === 'Savings' ? C.gold : C.rose}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

// ── Power BI card ──────────────────────────────────────────────────────────
function PowerBICard() {
  return (
    <Card>
      <SectionLabel>Power BI Integration</SectionLabel>
      <p style={{ fontSize: 13, color: C.muted, margin: '4px 0 14px', lineHeight: 1.7 }}>
        Export full dataset → Power BI Desktop → Get Data → Web →{' '}
        <code style={{ background: C.surface, padding: '2px 6px', borderRadius: 4, fontSize: 12, color: C.teal }}>
          http://localhost:8000/export/powerbi
        </code>
      </p>
      <a href="http://localhost:8000/export/powerbi" download style={{ textDecoration: 'none' }}>
        <button style={{
          width: '100%', background: `${C.violet}18`, border: `1px solid ${C.violet}44`,
          color: C.violet, borderRadius: 8, padding: '10px 0', fontSize: 13,
          cursor: 'pointer', fontWeight: 600, letterSpacing: 0.8,
        }}>⬇ Download Power BI CSV</button>
      </a>
    </Card>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════════
export default function App() {
  const [tab,      setTab]      = useState('overview')
  const [user,     setUser]     = useState(() => {
    const t = localStorage.getItem('fs_token')
    const u = localStorage.getItem('fs_username')
    return t && u ? { token: t, username: u } : null
  })
  const [menuOpen, setMenuOpen] = useState(false)

  // Dashboard data
  const [monthly,    setMonthly]    = useState([])
  const [categories, setCategories] = useState([])
  const [budget,     setBudget]     = useState([])
  const [recent,     setRecent]     = useState([])
  const [insights,   setInsights]   = useState([])
  const [payments,   setPayments]   = useState([])
  const [locations,  setLocations]  = useState([])
  const [trajectory, setTrajectory] = useState([])
  const [forecasts,  setForecasts]  = useState([])
  const [error,      setError]      = useState(false)

  useEffect(() => {
    Promise.all([
      fetchMonthly(), fetchCategories(), fetchBudget(), fetchRecent(12),
      fetchInsights(), fetchPaymentModes(), fetchLocations(),
      fetchTrajectory(), fetchForecasts(),
    ]).then(([m,c,b,r,ins,p,l,tr,f]) => {
      setMonthly(m); setCategories(c); setBudget(b); setRecent(r)
      setInsights(ins); setPayments(p); setLocations(l)
      setTrajectory(tr); setForecasts(f)
    }).catch(() => setError(true))
  }, [])

  const logout = () => {
    localStorage.removeItem('fs_token')
    localStorage.removeItem('fs_username')
    setUser(null)
    setMenuOpen(false)
  }

  // ── Auth gate ───────────────────────────────────────────────────────────
  if (!user) return <AuthPage onAuth={data => setUser(data)} />

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: C.bg, minHeight: '100vh', color: C.text }}>
      <style>{`
        @keyframes fadeIn  { from{opacity:0;transform:translateY(8px)}  to{opacity:1;transform:translateY(0)} }
        @keyframes spin    { to{transform:rotate(360deg)} }
        @keyframes pulse   { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes slideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes bounce  { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
        select option { background: #161A22; }
        * { box-sizing: border-box; }
      `}</style>

      {/* ── Header ── */}
      <div style={{
        background: C.surface, borderBottom: `1px solid ${C.border}`,
        padding: '0 24px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', height: 60,
        position: 'sticky', top: 0, zIndex: 200,
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 17, boxShadow: `0 0 14px ${C.goldDim}55`,
          }}>◈</div>
          <div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, fontFamily: "'Playfair Display', serif", color: C.gold }}>FinSight</p>
            <p style={{ margin: 0, fontSize: 8, color: C.muted, letterSpacing: 3, textTransform: 'uppercase' }}>AI Financial Intelligence</p>
          </div>
        </div>

        {/* Tabs — horizontal scroll on smaller screens */}
        <div style={{ display: 'flex', gap: 3, overflowX: 'auto', padding: '4px 0' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              background: tab === t.id ? `${C.gold}18` : 'transparent',
              border: tab === t.id ? `1px solid ${C.goldDim}` : '1px solid transparent',
              color: tab === t.id ? C.gold : C.muted,
              borderRadius: 8, padding: '5px 12px', fontSize: 11,
              cursor: 'pointer', fontWeight: tab === t.id ? 600 : 400,
              whiteSpace: 'nowrap', transition: 'all 0.2s',
              display: 'flex', alignItems: 'center', gap: 5,
            }}>
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* User menu */}
        <div style={{ position: 'relative' }}>
          <button onClick={() => setMenuOpen(o => !o)} style={{
            background: `${C.gold}15`, border: `1px solid ${C.goldDim}44`,
            color: C.gold, borderRadius: 20, padding: '5px 14px',
            cursor: 'pointer', fontSize: 12, fontWeight: 600,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span>👤</span>
            <span style={{ maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.username}
            </span>
            <span style={{ fontSize: 9 }}>▼</span>
          </button>
          {menuOpen && (
            <div style={{
              position: 'absolute', right: 0, top: '110%', minWidth: 160,
              background: C.card, border: `1px solid ${C.border}`,
              borderRadius: 12, overflow: 'hidden', boxShadow: '0 8px 32px #00000060',
              zIndex: 300,
            }}>
              <div style={{ padding: '10px 14px', borderBottom: `1px solid ${C.border}` }}>
                <p style={{ margin: 0, fontSize: 11, color: C.muted }}>Signed in as</p>
                <p style={{ margin: 0, fontSize: 13, color: C.text, fontWeight: 600 }}>{user.username}</p>
              </div>
              <button onClick={() => { setMenuOpen(false) }} style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '10px 14px', background: 'transparent', border: 'none',
                color: C.text, cursor: 'pointer', fontSize: 13,
              }}
                onMouseEnter={e => e.currentTarget.style.background = C.surface}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >⚙️ Settings</button>
              <button onClick={logout} style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '10px 14px', background: 'transparent', border: 'none',
                color: C.rose, cursor: 'pointer', fontSize: 13,
              }}
                onMouseEnter={e => e.currentTarget.style.background = `${C.rose}15`}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >🚪 Sign Out</button>
            </div>
          )}
        </div>
      </div>

      {/* Backend error banner */}
      {error && (
        <div style={{
          background: `${C.rose}15`, border: `1px solid ${C.rose}33`,
          margin: '12px 24px 0', borderRadius: 10, padding: '10px 16px',
        }}>
          <p style={{ color: C.rose, fontSize: 13, margin: 0 }}>
            ⚠ Cannot connect to backend. Run:{' '}
            <code style={{ background: C.surface, padding: '2px 8px', borderRadius: 4 }}>
              cd backend && uvicorn main:app --reload
            </code>
          </p>
        </div>
      )}

      {/* ── Page content ── */}
      <div style={{ padding: '24px 24px 48px', display: 'flex', flexDirection: 'column', gap: 22, animation: 'fadeIn 0.3s ease' }}>

        {/* OVERVIEW */}
        {tab === 'overview' && <>
          <KPICards monthly={monthly} />
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
            <CashFlowChart data={monthly} />
            <CategoryDonut data={categories} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 20 }}>
            <Heatmap />
            <RecentList data={recent} />
          </div>
          <BudgetTracker data={budget} />
          <InsightsPanel insights={insights} />
        </>}

        {/* ANALYTICS */}
        {tab === 'analytics' && <>
          <KPICards monthly={monthly} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <MonthlyBarChart data={monthly} />
            <SpendingRadar data={categories} />
          </div>
          <SavingsTrajectory data={trajectory} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <PaymentModeChart data={payments} />
            <LocationChart data={locations} />
          </div>
          <InsightsPanel insights={insights} />
        </>}

        {/* PREDICT */}
        {tab === 'predict' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 20, alignItems: 'start' }}>
            <PredictionPanel forecasts={forecasts} />
            <PowerBICard />
          </div>
        )}

        {/* AI ADVISOR */}
        {tab === 'advisor' && <AIAdvisor />}

        {/* HEALTH SCORE */}


        {/* OCR SCANNER */}
        {tab === 'ocr' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>
            <OCRScanner />
            <Card>
              <SectionLabel>How OCR Scanning Works</SectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
                {[
                  { step: '1', text: 'Upload a receipt/bill photo (JPG or PNG)', icon: '📸' },
                  { step: '2', text: 'AI preprocesses the image for clarity',    icon: '🔧' },
                  { step: '3', text: 'Tesseract OCR extracts all text',           icon: '🔍' },
                  { step: '4', text: 'Parser finds amount, date, merchant',       icon: '📊' },
                  { step: '5', text: 'Category is auto-detected by keywords',     icon: '🏷️' },
                  { step: '6', text: 'Review and confirm before saving',          icon: '✅' },
                ].map(s => (
                  <div key={s.step} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                      background: `${C.gold}22`, border: `1px solid ${C.gold}44`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, color: C.gold, fontWeight: 700,
                    }}>{s.step}</div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingTop: 4 }}>
                      <span>{s.icon}</span>
                      <span style={{ fontSize: 13, color: C.text }}>{s.text}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 16, padding: '10px 14px', background: `${C.amber}10`, border: `1px solid ${C.amber}33`, borderRadius: 8 }}>
                <p style={{ color: C.amber, fontSize: 11, margin: 0 }}>
                  Install Tesseract: <code>sudo apt install tesseract-ocr</code> (Linux) or
                  download from GitHub (Windows). Then: <code>pip install pytesseract Pillow</code>
                </p>
              </div>
            </Card>
          </div>
        )}

        {/* PDF REPORT */}
        {tab === 'report' && <PDFReport />}

        {/* TRANSACTIONS */}
        {tab === 'transactions' && <Transactions />}

      </div>

      {/* Floating chatbot — always visible when logged in */}
      <Chatbot />
    </div>
  )
}
