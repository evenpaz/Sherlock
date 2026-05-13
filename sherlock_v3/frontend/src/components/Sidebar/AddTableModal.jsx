import { useState, useRef } from 'react'
import { X, Upload, Trash2 } from 'lucide-react'
import { createTable, uploadFile } from '../../api/client.js'

const ALLOWED_EXTS = ['.csv', '.xlsx']

export default function AddTableModal({ onClose, onSuccess }) {
  const [step,        setStep]        = useState(1)
  const [tableName,   setTableName]   = useState('')
  const [description, setDescription] = useState('')
  const [file,        setFile]        = useState(null)
  const [isDragging,  setIsDragging]  = useState(false)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState(null)
  const fileRef = useRef(null)

  const pickFile = (incoming) => {
    const f = Array.from(incoming).find((f) =>
      ALLOWED_EXTS.includes(f.name.slice(f.name.lastIndexOf('.')).toLowerCase())
    )
    if (f) setFile(f)
  }

  const handleSubmit = async () => {
    setLoading(true); setError(null)
    try {
      await createTable(tableName.trim(), description.trim())
      if (file) await uploadFile('table', tableName.trim(), file)
      onSuccess()
    } catch (err) {
      setError(err.response?.data?.detail ?? err.message)
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.65)', zIndex: 100 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ width: 460, background: '#161b22', border: '1px solid #30363d', borderRadius: 14, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

        <div className="flex items-center justify-between" style={{ padding: '16px 20px', borderBottom: '1px solid #30363d' }}>
          <div className="flex items-center gap-3">
            <span style={{ fontWeight: 700, fontSize: 15, color: '#e6edf3' }}>📊 הוסף טבלה</span>
            <div className="flex gap-1.5">
              {[1, 2].map((s) => (
                <div key={s} style={{ width: 20, height: 20, borderRadius: '50%', background: step >= s ? '#7c6af7' : '#30363d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#fff', fontWeight: 700 }}>{s}</div>
              ))}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}><X size={16} /></button>
        </div>

        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {step === 1 ? (
            <>
              <div>
                <label style={{ fontSize: 12, color: '#8b949e', display: 'block', marginBottom: 6 }}>שם הטבלה</label>
                <input autoFocus value={tableName} onChange={(e) => setTableName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && tableName.trim() && setStep(2)}
                  placeholder="לדוגמה: payments"
                  style={{ width: '100%', background: '#21262d', border: '1px solid #30363d', borderRadius: 8, padding: '10px 14px', color: '#e6edf3', fontSize: 14, outline: 'none', boxSizing: 'border-box', direction: 'ltr', textAlign: 'left' }}
                  onFocus={(e) => (e.target.style.borderColor = '#7c6af7')}
                  onBlur={(e) => (e.target.style.borderColor = '#30363d')}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, color: '#8b949e', display: 'block', marginBottom: 6 }}>תיאור קצר</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                  placeholder="מה הטבלה מייצגת?"
                  rows={3}
                  style={{ width: '100%', background: '#21262d', border: '1px solid #30363d', borderRadius: 8, padding: '10px 14px', color: '#e6edf3', fontSize: 14, outline: 'none', resize: 'vertical', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box', direction: 'rtl' }}
                  onFocus={(e) => (e.target.style.borderColor = '#7c6af7')}
                  onBlur={(e) => (e.target.style.borderColor = '#30363d')}
                />
              </div>
            </>
          ) : (
            <>
              <label style={{ fontSize: 13, color: '#8b949e' }}>העלה קובץ מבנה הטבלה (Excel / CSV)</label>
              <div
                onDrop={(e) => { e.preventDefault(); setIsDragging(false); pickFile(e.dataTransfer.files) }}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                onDragLeave={() => setIsDragging(false)}
                onClick={() => fileRef.current?.click()}
                style={{ border: `2px dashed ${isDragging ? '#7c6af7' : '#30363d'}`, borderRadius: 10, padding: '28px 20px', textAlign: 'center', cursor: 'pointer', background: isDragging ? 'rgba(124,106,247,0.06)' : 'transparent', transition: 'all 0.15s' }}>
                <Upload size={22} style={{ color: '#8b949e', margin: '0 auto 8px' }} />
                <div style={{ fontSize: 13, color: '#e6edf3' }}>גרור קובץ CSV / Excel לכאן</div>
                <div style={{ fontSize: 11, color: '#8b949e', marginTop: 4 }}>{ALLOWED_EXTS.join(', ')}</div>
              </div>
              <input ref={fileRef} type="file" accept={ALLOWED_EXTS.join(',')} style={{ display: 'none' }} onChange={(e) => pickFile(e.target.files)} />

              {file && (
                <div className="flex items-center gap-2" style={{ padding: '6px 10px', background: '#21262d', borderRadius: 7, border: '1px solid #30363d', fontSize: 12 }}>
                  <span>📊</span>
                  <span className="flex-1" style={{ color: '#e6edf3', direction: 'ltr', textAlign: 'left' }}>{file.name}</span>
                  <button onClick={() => setFile(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}><Trash2 size={12} /></button>
                </div>
              )}
            </>
          )}
          {error && <p style={{ fontSize: 12, color: '#f85149' }}>⚠ {error}</p>}
        </div>

        <div className="flex items-center gap-2 justify-end" style={{ padding: '14px 20px', borderTop: '1px solid #30363d' }}>
          {step === 2 && <button onClick={() => setStep(1)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', fontSize: 13, padding: '7px 0' }}>← חזור</button>}
          <div className="flex-1" />
          <button onClick={onClose} style={{ background: 'none', border: '1px solid #30363d', cursor: 'pointer', color: '#8b949e', fontSize: 13, padding: '7px 14px', borderRadius: 7 }}>ביטול</button>
          {step === 1 ? (
            <button onClick={() => tableName.trim() && setStep(2)} disabled={!tableName.trim()}
              style={{ background: tableName.trim() ? '#7c6af7' : '#21262d', border: 'none', cursor: tableName.trim() ? 'pointer' : 'not-allowed', color: tableName.trim() ? '#fff' : '#8b949e', fontSize: 13, fontWeight: 600, padding: '7px 18px', borderRadius: 7 }}>
              המשך ←
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={loading}
              style={{ background: loading ? '#21262d' : '#7c6af7', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', color: loading ? '#8b949e' : '#fff', fontSize: 13, fontWeight: 600, padding: '7px 18px', borderRadius: 7 }}>
              {loading ? 'מוסיף…' : '✓ הוסף טבלה'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
