import { useState, useEffect, useCallback } from 'react'
import { Card, SectionLabel, Pill, GoldButton, StyledInput, StyledSelect } from './UI'
import { C, CATEGORIES_EXPENSE, PAYMENT_MODES, LOCATIONS, CATEGORY_COLORS, fmtK } from '../constants'
import { fetchTransactions, addTransaction, deleteTransaction } from '../api'

const ALL_CATEGORIES = [...CATEGORIES_EXPENSE, 'Salary', 'Freelance', 'Savings']
const PAGE_SIZE = 20

// ── Safe field getters (guard against undefined / null) ───────────────────
const safe = (v, fallback = '—') => (v !== undefined && v !== null && v !== '') ? v : fallback
const safeNum = (v) => {
  const n = parseFloat(v)
  return isNaN(n) ? 0 : n
}

// ── Amount cell ───────────────────────────────────────────────────────────
function AmountCell({ amount, expenseType }) {
  const n = safeNum(amount)
  const isIncome  = expenseType === 'Income'
  const isSavings = expenseType === 'Savings'
  const color = isIncome ? C.teal : isSavings ? C.gold : C.text
  const prefix = isIncome ? '+' : ''
  return (
    <td style={{ padding: '11px 10px', fontFamily: "'DM Mono', monospace", fontWeight: 700, color, whiteSpace: 'nowrap' }}>
      {prefix}{fmtK(n)}
    </td>
  )
}

// ── Category cell ─────────────────────────────────────────────────────────
function CategoryCell({ category }) {
  const label = safe(category)
  const color = CATEGORY_COLORS[label] || C.muted
  return (
    <td style={{ padding: '11px 10px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <div style={{ width: 8, height: 8, borderRadius: 2, flexShrink: 0, background: color }} />
        <span style={{ color: C.text }}>{label}</span>
      </div>
    </td>
  )
}

// ── Type badge cell ───────────────────────────────────────────────────────
function TypeCell({ expenseType }) {
  const label = safe(expenseType, 'Expense')
  const color = label === 'Income' ? C.teal : label === 'Savings' ? C.gold : C.rose
  return (
    <td style={{ padding: '11px 10px' }}>
      <Pill label={label} color={color} />
    </td>
  )
}

// ── Main component ────────────────────────────────────────────────────────
export default function Transactions() {
  const [data,    setData]    = useState([])
  const [total,   setTotal]   = useState(0)
  const [page,    setPage]    = useState(0)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const [filter,  setFilter]  = useState({ type: 'All', category: 'All', search: '' })
  const [addOpen, setAddOpen] = useState(false)
  const [form,    setForm]    = useState({
    Date: '', Category: 'Food', Amount: '',
    Payment_Mode: 'UPI', Location: 'Kochi', Expense_Type: 'Expense',
  })
  const [saving, setSaving] = useState(false)

  // ── Fetch page ──────────────────────────────────────────────────────────
  const load = useCallback(async (p = 0) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchTransactions(PAGE_SIZE, p * PAGE_SIZE)

      // ── DEBUG: log raw API response so you can inspect in browser console ──
      console.log('[Transactions] API response:', res)
      if (res?.data?.length > 0) {
        console.log('[Transactions] First record keys:', Object.keys(res.data[0]))
        console.log('[Transactions] First record:', res.data[0])
      }

      setTotal(res?.total ?? 0)
      setData(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      console.error('[Transactions] Fetch error:', err)
      setError('Could not load transactions. Is the backend running?')
    }
    setLoading(false)
  }, [])

  useEffect(() => { load(page) }, [page, load])

  // ── Client-side filter on loaded page ───────────────────────────────────
  const filtered = data.filter((t) => {
    // All field access uses lowercase snake_case — matches normalised API response
    const expType  = safe(t.expense_type, '')
    const cat      = safe(t.category, '')
    const loc      = safe(t.location, '')

    if (filter.type !== 'All' && expType !== filter.type) return false
    if (filter.category !== 'All' && cat !== filter.category) return false
    if (filter.search) {
      const q = filter.search.toLowerCase()
      if (!cat.toLowerCase().includes(q) && !loc.toLowerCase().includes(q)) return false
    }
    return true
  })

  // ── Add transaction ──────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!form.Date || !form.Amount) return
    setSaving(true)
    try {
      await addTransaction({ ...form, Amount: parseFloat(form.Amount) })
      setAddOpen(false)
      setForm({ Date: '', Category: 'Food', Amount: '', Payment_Mode: 'UPI', Location: 'Kochi', Expense_Type: 'Expense' })
      setPage(0)
      load(0)
    } catch (err) {
      console.error('[Transactions] Add error:', err)
    }
    setSaving(false)
  }

  // ── Delete transaction ───────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return
    try {
      await deleteTransaction(id)
      load(page)
    } catch (err) {
      console.error('[Transactions] Delete error:', err)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── Filter bar + Add button ── */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <StyledInput
          placeholder="Search category / location…"
          value={filter.search}
          onChange={(e) => setFilter((f) => ({ ...f, search: e.target.value }))}
          style={{ flex: '1 1 180px', maxWidth: 260 }}
        />
        <StyledSelect
          value={filter.type}
          onChange={(e) => setFilter((f) => ({ ...f, type: e.target.value }))}
        >
          {['All', 'Expense', 'Income', 'Savings'].map((t) => <option key={t}>{t}</option>)}
        </StyledSelect>
        <StyledSelect
          value={filter.category}
          onChange={(e) => setFilter((f) => ({ ...f, category: e.target.value }))}
        >
          <option>All</option>
          {ALL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </StyledSelect>
        <GoldButton onClick={() => setAddOpen(!addOpen)}>+ Add Transaction</GoldButton>
      </div>

      {/* ── Add transaction form ── */}
      {addOpen && (
        <Card style={{ animation: 'fadeIn 0.2s ease' }}>
          <SectionLabel>New Transaction</SectionLabel>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
            {[
              { key: 'Date',   label: 'Date',       type: 'date'   },
              { key: 'Amount', label: 'Amount (₹)', type: 'number' },
            ].map(({ key, label, type }) => (
              <div key={key} style={{ flex: '1 1 140px' }}>
                <p style={{ fontSize: 10, color: C.muted, margin: '0 0 5px', letterSpacing: 2, textTransform: 'uppercase' }}>{label}</p>
                <StyledInput
                  type={type}
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              </div>
            ))}
            {[
              { key: 'Category',     label: 'Category', opts: ALL_CATEGORIES },
              { key: 'Payment_Mode', label: 'Payment',  opts: PAYMENT_MODES  },
              { key: 'Location',     label: 'Location', opts: LOCATIONS      },
              { key: 'Expense_Type', label: 'Type',     opts: ['Expense', 'Income', 'Savings'] },
            ].map(({ key, label, opts }) => (
              <div key={key} style={{ flex: '1 1 130px' }}>
                <p style={{ fontSize: 10, color: C.muted, margin: '0 0 5px', letterSpacing: 2, textTransform: 'uppercase' }}>{label}</p>
                <StyledSelect
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  style={{ width: '100%' }}
                >
                  {opts.map((o) => <option key={o}>{o}</option>)}
                </StyledSelect>
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <GoldButton onClick={handleAdd}>{saving ? 'Saving…' : 'Save'}</GoldButton>
              <button
                onClick={() => setAddOpen(false)}
                style={{ background: 'transparent', border: `1px solid ${C.border}`, color: C.muted, borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 12 }}
              >
                Cancel
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* ── Error banner ── */}
      {error && (
        <div style={{ padding: '10px 16px', background: `${C.rose}15`, border: `1px solid ${C.rose}33`, borderRadius: 10 }}>
          <p style={{ color: C.rose, fontSize: 13, margin: 0 }}>⚠ {error}</p>
        </div>
      )}

      {/* ── Transactions table ── */}
      <Card style={{ overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <SectionLabel>All Transactions</SectionLabel>
          <span style={{ fontSize: 11, color: C.muted }}>
            {total.toLocaleString('en-IN')} records
            {filter.type !== 'All' || filter.category !== 'All' || filter.search
              ? ` · ${filtered.length} shown`
              : ''}
          </span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              border: `3px solid ${C.border}`, borderTopColor: C.gold,
              animation: 'spin 0.8s linear infinite',
              margin: '0 auto 10px',
            }} />
            <p style={{ color: C.muted, fontSize: 13 }}>Loading transactions…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <p style={{ color: C.muted, fontSize: 22, marginBottom: 8 }}>📭</p>
            <p style={{ color: C.muted, fontSize: 14 }}>No transactions found</p>
            <p style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>Try adjusting your filters</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 680 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {['Date', 'Category', 'Amount', 'Payment', 'Location', 'Type', ''].map((h) => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '8px 10px',
                    color: C.muted, fontSize: 9, letterSpacing: 2,
                    textTransform: 'uppercase', fontWeight: 500,
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((t, idx) => {
                // ── DEBUG: log first row to confirm field values in console ──
                if (idx === 0) {
                  console.log('[Transactions] Rendering row 0:', t)
                }

                const id          = t.id
                const date        = safe(t.date)
                const category    = safe(t.category)
                const amount      = safeNum(t.amount)
                const paymentMode = safe(t.payment_mode)
                const location    = safe(t.location)
                const expenseType = safe(t.expense_type, 'Expense')

                return (
                  <tr
                    key={id ?? idx}
                    style={{ borderBottom: `1px solid ${C.border}22`, transition: 'background 0.15s', cursor: 'default' }}
                    onMouseEnter={(e) => e.currentTarget.style.background = C.surface}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    {/* Date */}
                    <td style={{ padding: '11px 10px', color: C.muted, fontFamily: "'DM Mono', monospace", fontSize: 12, whiteSpace: 'nowrap' }}>
                      {date}
                    </td>

                    {/* Category */}
                    <CategoryCell category={category} />

                    {/* Amount */}
                    <AmountCell amount={amount} expenseType={expenseType} />

                    {/* Payment mode */}
                    <td style={{ padding: '11px 10px', color: C.muted }}>
                      {paymentMode}
                    </td>

                    {/* Location */}
                    <td style={{ padding: '11px 10px', color: C.muted }}>
                      {location}
                    </td>

                    {/* Type badge */}
                    <TypeCell expenseType={expenseType} />

                    {/* Delete */}
                    <td style={{ padding: '11px 10px' }}>
                      <button
                        onClick={() => handleDelete(id)}
                        style={{
                          background: 'transparent', border: 'none',
                          color: C.muted, cursor: 'pointer',
                          fontSize: 14, padding: '2px 6px', borderRadius: 4,
                          transition: 'color 0.15s',
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.color = C.rose}
                        onMouseLeave={(e) => e.currentTarget.style.color = C.muted}
                        title="Delete"
                      >✕</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {/* ── Pagination ── */}
        {!loading && total > PAGE_SIZE && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 20 }}>
            <button
              onClick={() => setPage(0)}
              disabled={page === 0}
              style={{ background: C.surface, border: `1px solid ${C.border}`, color: page === 0 ? C.muted : C.text, borderRadius: 6, padding: '5px 10px', cursor: page === 0 ? 'default' : 'pointer', fontSize: 12 }}
            >«</button>
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              style={{ background: C.surface, border: `1px solid ${C.border}`, color: page === 0 ? C.muted : C.text, borderRadius: 6, padding: '5px 14px', cursor: page === 0 ? 'default' : 'pointer', fontSize: 12 }}
            >← Prev</button>
            <span style={{ fontSize: 12, color: C.muted, padding: '5px 10px', background: C.surface, borderRadius: 6, border: `1px solid ${C.border}` }}>
              Page {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              style={{ background: C.surface, border: `1px solid ${C.border}`, color: page >= totalPages - 1 ? C.muted : C.text, borderRadius: 6, padding: '5px 14px', cursor: page >= totalPages - 1 ? 'default' : 'pointer', fontSize: 12 }}
            >Next →</button>
            <button
              onClick={() => setPage(totalPages - 1)}
              disabled={page >= totalPages - 1}
              style={{ background: C.surface, border: `1px solid ${C.border}`, color: page >= totalPages - 1 ? C.muted : C.text, borderRadius: 6, padding: '5px 10px', cursor: page >= totalPages - 1 ? 'default' : 'pointer', fontSize: 12 }}
            >»</button>
          </div>
        )}
      </Card>
    </div>
  )
}
