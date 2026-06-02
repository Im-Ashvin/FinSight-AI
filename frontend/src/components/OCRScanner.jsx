import { useState, useRef } from 'react'
import { Card, SectionLabel, GoldButton, StyledSelect } from './UI'
import { C, CATEGORIES_EXPENSE, PAYMENT_MODES, LOCATIONS } from '../constants'
import { scanOCR, addTransaction } from '../api'

export default function OCRScanner() {
  const [file,      setFile]      = useState(null)
  const [preview,   setPreview]   = useState(null)
  const [scanning,  setScanning]  = useState(false)
  const [result,    setResult]    = useState(null)
  const [saved,     setSaved]     = useState(false)
  const [saving,    setSaving]    = useState(false)
  const [drag,      setDrag]      = useState(false)
  const [editForm,  setEditForm]  = useState(null)
  const inputRef = useRef()

  const handleFile = (f) => {
    if (!f) return
    setFile(f)
    setResult(null)
    setSaved(false)
    setEditForm(null)
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target.result)
    reader.readAsDataURL(f)
  }

  const scan = async () => {
    if (!file) return
    setScanning(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await scanOCR(fd)
      setResult(res)
      setEditForm({
        Date:         res.date         || new Date().toISOString().slice(0,10),
        Category:     res.category     || 'Shopping',
        Amount:       res.amount       || '',
        Payment_Mode: 'UPI',
        Location:     'Kochi',
        Expense_Type: 'Expense',
      })
    } catch {
      setResult({ success: false, note: 'Scan failed. Is the backend running?' })
    }
    setScanning(false)
  }

  const save = async () => {
    if (!editForm || !editForm.Amount) return
    setSaving(true)
    try {
      await addTransaction({ ...editForm, Amount: parseFloat(editForm.Amount) })
      setSaved(true)
    } catch {
      alert('Save failed')
    }
    setSaving(false)
  }

  const reset = () => {
    setFile(null); setPreview(null); setResult(null)
    setSaved(false); setEditForm(null)
  }

  const confColor = result?.confidence === 'high' ? C.success
                  : result?.confidence === 'low'  ? C.amber
                  : C.muted

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card glow>
        <SectionLabel>OCR Bill & Receipt Scanner</SectionLabel>
        <p style={{ fontSize: 13, color: C.muted, margin: '0 0 16px', lineHeight: 1.7 }}>
          Upload a photo of any bill, receipt, or invoice. The AI will extract the amount,
          date, merchant, and category automatically.
          {!result?.ocr_available && result && (
            <span style={{ color: C.amber }}> (Demo mode — install tesseract-ocr for real scanning)</span>
          )}
        </p>

        {/* Drop zone */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]) }}
          style={{
            border: `2px dashed ${drag ? C.gold : C.border}`,
            borderRadius: 14, padding: '32px 20px', textAlign: 'center',
            cursor: 'pointer', background: drag ? `${C.gold}08` : C.surface,
            transition: 'all 0.2s', marginBottom: 16,
          }}
        >
          <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files[0])} />
          {preview ? (
            <img src={preview} alt="Bill preview" style={{
              maxHeight: 200, maxWidth: '100%', borderRadius: 8,
              objectFit: 'contain', marginBottom: 8,
            }} />
          ) : (
            <>
              <p style={{ fontSize: 32, margin: '0 0 8px' }}>📸</p>
              <p style={{ color: C.text, fontSize: 14, margin: '0 0 4px' }}>
                Drag & drop or click to upload
              </p>
              <p style={{ color: C.muted, fontSize: 12, margin: 0 }}>
                Supports JPG, PNG, WEBP — bills, receipts, invoices
              </p>
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <GoldButton onClick={scan} style={{ flex: 1, opacity: !file || scanning ? 0.6 : 1 }}>
            {scanning ? '🔍 Scanning…' : '🔍 Scan Receipt'}
          </GoldButton>
          {(file || result) && (
            <button onClick={reset} style={{
              background: 'transparent', border: `1px solid ${C.border}`,
              color: C.muted, borderRadius: 8, padding: '8px 16px',
              cursor: 'pointer', fontSize: 12,
            }}>Reset</button>
          )}
        </div>
      </Card>

      {/* Extraction result */}
      {result && (
        <Card style={{ animation: 'fadeIn 0.3s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <SectionLabel>Extracted Data</SectionLabel>
            <span style={{
              fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
              background: `${confColor}22`, color: confColor, border: `1px solid ${confColor}44`,
              textTransform: 'uppercase', letterSpacing: 1,
            }}>
              {result.confidence || 'unknown'} confidence
            </span>
          </div>

          {result.note && (
            <div style={{ padding: '8px 12px', background: `${C.amber}15`, borderRadius: 8, marginBottom: 12, border: `1px solid ${C.amber}33` }}>
              <p style={{ color: C.amber, fontSize: 12, margin: 0 }}>ℹ {result.note}</p>
            </div>
          )}

          {editForm && !saved && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                {[
                  { key: 'Date',   label: 'Date',       type: 'date'   },
                  { key: 'Amount', label: 'Amount (₹)', type: 'number' },
                ].map(({ key, label, type }) => (
                  <div key={key}>
                    <p style={{ fontSize: 10, color: C.muted, margin: '0 0 5px', letterSpacing: 2, textTransform: 'uppercase' }}>{label}</p>
                    <input type={type} value={editForm[key]}
                      onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                      style={{ width: '100%', boxSizing: 'border-box', background: C.surface, border: `1px solid ${C.border}`, color: C.text, borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none' }} />
                  </div>
                ))}
                {[
                  { key: 'Category',     label: 'Category',     opts: CATEGORIES_EXPENSE },
                  { key: 'Payment_Mode', label: 'Payment Mode', opts: PAYMENT_MODES      },
                  { key: 'Location',     label: 'Location',     opts: LOCATIONS          },
                  { key: 'Expense_Type', label: 'Type',         opts: ['Expense','Income','Savings'] },
                ].map(({ key, label, opts }) => (
                  <div key={key}>
                    <p style={{ fontSize: 10, color: C.muted, margin: '0 0 5px', letterSpacing: 2, textTransform: 'uppercase' }}>{label}</p>
                    <StyledSelect value={editForm[key]} onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))} style={{ width: '100%' }}>
                      {opts.map(o => <option key={o}>{o}</option>)}
                    </StyledSelect>
                  </div>
                ))}
              </div>

              {/* Merchant preview */}
              {result.merchant && (
                <div style={{ padding: '8px 14px', background: C.surface, borderRadius: 8, marginBottom: 14 }}>
                  <p style={{ fontSize: 11, color: C.muted, margin: '0 0 2px' }}>Detected Merchant</p>
                  <p style={{ fontSize: 13, color: C.text, margin: 0, fontWeight: 500 }}>{result.merchant}</p>
                </div>
              )}

              <GoldButton onClick={save} style={{ width: '100%' }}>
                {saving ? 'Saving…' : '✓ Confirm & Save Transaction'}
              </GoldButton>
            </>
          )}

          {saved && (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <p style={{ fontSize: 32, margin: '0 0 8px' }}>✅</p>
              <p style={{ fontSize: 15, color: C.success, fontWeight: 600, margin: 0 }}>Transaction saved successfully!</p>
              <button onClick={reset} style={{ marginTop: 12, background: 'transparent', border: `1px solid ${C.border}`, color: C.muted, borderRadius: 8, padding: '7px 18px', cursor: 'pointer', fontSize: 12 }}>
                Scan another receipt
              </button>
            </div>
          )}

          {/* Raw OCR text */}
          {result.raw_text && result.raw_text.length > 10 && (
            <details style={{ marginTop: 14 }}>
              <summary style={{ fontSize: 11, color: C.muted, cursor: 'pointer' }}>Raw OCR text</summary>
              <pre style={{ fontSize: 10, color: C.muted, background: C.surface, padding: 10, borderRadius: 6, marginTop: 6, overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
                {result.raw_text}
              </pre>
            </details>
          )}
        </Card>
      )}
    </div>
  )
}
