import { C } from '../constants'

export const Card = ({ children, style = {}, glow = false }) => (
  <div style={{
    background: C.card,
    border: `1px solid ${glow ? C.goldDim : C.border}`,
    borderRadius: 16,
    padding: '20px 24px',
    boxShadow: glow ? `0 0 32px ${C.goldDim}44` : '0 4px 24px #00000040',
    ...style,
  }}>
    {children}
  </div>
)

export const SectionLabel = ({ children }) => (
  <p style={{
    fontSize: 10, letterSpacing: 3, color: C.muted,
    textTransform: 'uppercase', margin: '0 0 10px',
//     fontFamily: "'DM Mono', monospace",
  }}>
    {children}
  </p>
)

export const BigNum = ({ value, color = C.gold }) => (
  <p style={{
    fontSize: 28, fontWeight: 700, color, margin: 0,
    letterSpacing: -1,
  }}>
    {value}
  </p>
)

export const Pill = ({ label, color }) => (
  <span style={{
    fontSize: 10, fontWeight: 600, padding: '2px 8px',
    borderRadius: 20, background: `${color}22`, color,
    border: `1px solid ${color}44`, letterSpacing: 1,
    textTransform: 'uppercase', whiteSpace: 'nowrap',
  }}>
    {label}
  </span>
)

export const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: C.surface, border: `1px solid ${C.border}`,
      borderRadius: 10, padding: '10px 14px', minWidth: 140,
    }}>
      <p style={{ color: C.muted, fontSize: 11, margin: '0 0 6px', letterSpacing: 2 }}>{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color, fontSize: 13, margin: '2px 0', fontWeight: 600 }}>
          {p.name}: ₹{Number(p.value).toLocaleString('en-IN')}
        </p>
      ))}
    </div>
  )
}

export const Spinner = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
    <div style={{
      width: 32, height: 32, borderRadius: '50%',
      border: `3px solid ${C.border}`,
      borderTopColor: C.gold,
      animation: 'spin 0.8s linear infinite',
    }} />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
)

export const StyledSelect = ({ value, onChange, children, style = {} }) => (
  <select value={value} onChange={onChange} style={{
    background: C.surface, border: `1px solid ${C.border}`,
    color: C.text, borderRadius: 8, padding: '8px 12px',
    fontSize: 13, outline: 'none', cursor: 'pointer', ...style,
  }}>
    {children}
  </select>
)

export const StyledInput = ({ style = {}, ...props }) => (
  <input {...props} style={{
    background: C.surface, border: `1px solid ${C.border}`,
    color: C.text, borderRadius: 8, padding: '8px 14px',
    fontSize: 13, outline: 'none', width: '100%', ...style,
  }} />
)

export const GoldButton = ({ children, onClick, style = {} }) => (
  <button onClick={onClick} style={{
    background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
    border: 'none', color: '#0A0C10', borderRadius: 8,
    padding: '8px 20px', fontWeight: 700, fontSize: 13,
    cursor: 'pointer', letterSpacing: 0.5, ...style,
  }}>
    {children}
  </button>
)
