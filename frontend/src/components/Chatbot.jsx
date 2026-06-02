import { useState, useRef, useEffect } from 'react'
import { C } from '../constants'
import { sendChat } from '../api'

const SUGGESTIONS = [
  "What was my highest spending month?",
  "How much did I spend on Food?",
  "Show my top 5 expenses",
  "What is my savings rate?",
  "Which category increased the most?",
  "Show expense breakdown by category",
]

function Message({ msg }) {
  const isBot = msg.role === 'bot'
  return (
    <div style={{
      display: 'flex', justifyContent: isBot ? 'flex-start' : 'flex-end',
      marginBottom: 10, animation: 'fadeIn 0.2s ease',
    }}>
      {isBot && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%', flexShrink: 0, marginRight: 8,
          background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, alignSelf: 'flex-end',
        }}>◈</div>
      )}
      <div style={{
        maxWidth: '78%',
        background: isBot ? C.card : `linear-gradient(135deg, ${C.gold}CC, ${C.goldDim}CC)`,
        border: `1px solid ${isBot ? C.border : 'transparent'}`,
        borderRadius: isBot ? '16px 16px 16px 4px' : '16px 16px 4px 16px',
        padding: '10px 14px',
        color: isBot ? C.text : '#0A0C10',
      }}>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {msg.text}
        </p>
        <p style={{ margin: '4px 0 0', fontSize: 9, color: isBot ? C.muted : '#0A0C1066', textAlign: 'right' }}>
          {msg.time}
        </p>
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
      <div style={{
        width: 28, height: 28, borderRadius: '50%',
        background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
      }}>◈</div>
      <div style={{
        background: C.card, border: `1px solid ${C.border}`,
        borderRadius: '16px 16px 16px 4px', padding: '12px 16px',
        display: 'flex', gap: 4, alignItems: 'center',
      }}>
        {[0, 0.2, 0.4].map((delay, i) => (
          <div key={i} style={{
            width: 7, height: 7, borderRadius: '50%', background: C.gold,
            animation: `bounce 0.8s ${delay}s ease-in-out infinite`,
          }} />
        ))}
      </div>
    </div>
  )
}

export default function Chatbot() {
  const [open,    setOpen]    = useState(false)
  const [msgs,    setMsgs]    = useState([{
    role: 'bot', text: "Hi! I'm your FinSight AI assistant. Ask me anything about your finances.\n\nTry: \"What was my highest spending month?\"",
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  }])
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs, loading])

  const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  const send = async (text) => {
    const q = (text || input).trim()
    if (!q) return
    setInput('')
    setMsgs(m => [...m, { role: 'user', text: q, time: now() }])
    setLoading(true)
    try {
      const res = await sendChat(q)
      setMsgs(m => [...m, { role: 'bot', text: res.answer || 'No answer returned.', time: now() }])
    } catch {
      setMsgs(m => [...m, { role: 'bot', text: '⚠ Could not reach the backend. Is it running?', time: now() }])
    }
    setLoading(false)
  }

  return (
    <>
      <style>{`
        @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
        @keyframes slideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      {/* Floating button */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position: 'fixed', bottom: 28, right: 28, width: 56, height: 56,
          borderRadius: '50%', border: 'none', cursor: 'pointer', zIndex: 1000,
          background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
          boxShadow: `0 4px 24px ${C.goldDim}88`,
          fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'transform 0.2s',
        }}
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
        title="AI Financial Assistant"
      >
        {open ? '✕' : '💬'}
      </button>

      {/* Chat window */}
      {open && (
        <div style={{
          position: 'fixed', bottom: 96, right: 28, width: 380, height: 540,
          background: '#0D0F14', border: `1px solid ${C.border}`,
          borderRadius: 20, boxShadow: `0 20px 60px #00000080, 0 0 0 1px ${C.goldDim}22`,
          display: 'flex', flexDirection: 'column', zIndex: 999,
          animation: 'slideUp 0.3s ease',
          fontFamily: "'DM Sans', sans-serif",
        }}>
          {/* Header */}
          <div style={{
            padding: '14px 18px', borderBottom: `1px solid ${C.border}`,
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
            }}>◈</div>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: C.text }}>FinSight AI</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: C.success, animation: 'pulse 2s infinite' }} />
                <p style={{ margin: 0, fontSize: 10, color: C.muted }}>Online · Powered by your data</p>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px 0' }}>
            {msgs.map((m, i) => <Message key={i} msg={m} />)}
            {loading && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {msgs.length <= 2 && !loading && (
            <div style={{ padding: '8px 14px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {SUGGESTIONS.slice(0, 3).map(s => (
                <button key={s} onClick={() => send(s)} style={{
                  background: `${C.gold}15`, border: `1px solid ${C.goldDim}44`,
                  color: C.gold, borderRadius: 20, padding: '4px 10px',
                  fontSize: 10, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
                }}>{s}</button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{
            padding: '10px 14px 14px',
            display: 'flex', gap: 8, alignItems: 'center',
          }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !loading && send()}
              placeholder="Ask about your finances…"
              style={{
                flex: 1, background: C.surface, border: `1px solid ${C.border}`,
                color: C.text, borderRadius: 24, padding: '9px 16px',
                fontSize: 12, outline: 'none', fontFamily: "'DM Sans', sans-serif",
              }}
            />
            <button
              onClick={() => send()}
              disabled={loading || !input.trim()}
              style={{
                width: 36, height: 36, borderRadius: '50%', border: 'none', flexShrink: 0,
                background: !input.trim() || loading ? C.border
                  : `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`,
                color: !input.trim() || loading ? C.muted : '#0A0C10',
                fontSize: 16, cursor: !input.trim() || loading ? 'default' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s',
              }}
            >↑</button>
          </div>
        </div>
      )}
    </>
  )
}
