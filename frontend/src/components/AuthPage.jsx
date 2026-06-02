import { useState } from 'react'
import { C } from '../constants'
import { login, signup } from '../api'

const inp = {
  background: '#111318', border: '1px solid #1E2330', color: '#E8EAF0',
  borderRadius: 10, padding: '12px 16px', fontSize: 14, outline: 'none',
  width: '100%', boxSizing: 'border-box', fontFamily: "'DM Sans', sans-serif",
}

export default function AuthPage({ onAuth }) {
  const [mode,    setMode]    = useState('login')   // 'login' | 'signup'
  const [form,    setForm]    = useState({ username:'', password:'', email:'' })
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const set = (k, v) => { setForm(f => ({...f, [k]: v})); setError('') }

  const submit = async () => {
    if (!form.username || !form.password) { setError('Username and password are required'); return }
    setLoading(true)
    try {
      const fn   = mode === 'login' ? login : signup
      const data = await fn(form)
      localStorage.setItem('fs_token',    data.token)
      localStorage.setItem('fs_username', data.username)
      onAuth(data)
    } catch (e) {
      setError(e?.response?.data?.detail || 'Something went wrong')
    }
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh', background: C.bg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'DM Sans', sans-serif",
    }}>
      <style>{`@keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }`}</style>

      <div style={{
        width: 420, background: C.card, border: `1px solid ${C.border}`,
        borderRadius: 20, padding: '40px 36px',
        boxShadow: `0 0 60px ${C.goldDim}22`,
        animation: 'fadeUp 0.4s ease',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14, margin: '0 auto 12px',
            background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, boxShadow: `0 0 24px ${C.goldDim}66`,
          }}>◈</div>
          <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, color: C.gold, margin: 0, fontWeight: 700 }}>FinSight</p>
          <p style={{ fontSize: 11, color: C.muted, margin: '4px 0 0', letterSpacing: 3, textTransform: 'uppercase' }}>AI Financial Intelligence</p>
        </div>

        {/* Mode toggle */}
        <div style={{ display: 'flex', background: C.surface, borderRadius: 10, padding: 4, marginBottom: 24 }}>
          {['login', 'signup'].map(m => (
            <button key={m} onClick={() => { setMode(m); setError('') }} style={{
              flex: 1, padding: '8px 0', borderRadius: 8, border: 'none', cursor: 'pointer',
              background: mode === m ? `linear-gradient(135deg, ${C.gold}, ${C.goldDim})` : 'transparent',
              color: mode === m ? '#0A0C10' : C.muted,
              fontWeight: mode === m ? 700 : 400, fontSize: 13,
              textTransform: 'capitalize', transition: 'all 0.2s',
            }}>{m}</button>
          ))}
        </div>

        {/* Fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <p style={{ fontSize: 10, color: C.muted, margin: '0 0 6px', letterSpacing: 2, textTransform: 'uppercase' }}>Username</p>
            <input style={inp} placeholder="e.g. ashvin" value={form.username}
              onChange={e => set('username', e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()} />
          </div>
          {mode === 'signup' && (
            <div>
              <p style={{ fontSize: 10, color: C.muted, margin: '0 0 6px', letterSpacing: 2, textTransform: 'uppercase' }}>Email (optional)</p>
              <input style={inp} placeholder="you@example.com" value={form.email}
                onChange={e => set('email', e.target.value)} />
            </div>
          )}
          <div>
            <p style={{ fontSize: 10, color: C.muted, margin: '0 0 6px', letterSpacing: 2, textTransform: 'uppercase' }}>Password</p>
            <input style={inp} type="password" placeholder="••••••••" value={form.password}
              onChange={e => set('password', e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()} />
          </div>
        </div>

        {error && (
          <div style={{ marginTop: 14, padding: '10px 14px', background: `${C.rose}15`, border: `1px solid ${C.rose}33`, borderRadius: 8 }}>
            <p style={{ color: C.rose, fontSize: 12, margin: 0 }}>⚠ {error}</p>
          </div>
        )}

        <button onClick={submit} disabled={loading} style={{
          width: '100%', marginTop: 20, padding: '13px 0', borderRadius: 10, border: 'none',
          background: loading ? C.border : `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
          color: '#0A0C10', fontWeight: 700, fontSize: 14, cursor: loading ? 'default' : 'pointer',
          letterSpacing: 0.5, transition: 'all 0.2s',
        }}>
          {loading ? 'Please wait…' : (mode === 'login' ? 'Sign In →' : 'Create Account →')}
        </button>

        <p style={{ textAlign: 'center', fontSize: 12, color: C.muted, marginTop: 16 }}>
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <span onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError('') }}
            style={{ color: C.gold, cursor: 'pointer', textDecoration: 'underline' }}>
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </span>
        </p>
      </div>
    </div>
  )
}
