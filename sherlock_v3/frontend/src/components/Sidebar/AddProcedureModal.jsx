import { useState, useRef } from 'react'
import { X, Upload, Trash2 } from 'lucide-react'
import { createProcedure, uploadFile } from '../../api/client.js'

const SQL_EXTS = ['.sql', '.txt']

export default function AddProcedureModal({ onClose, onSuccess }) {
  const [step,      setStep]      = useState(1)
  const [procName,  setProcName]  = useState('')
  const [tab,       setTab]       = useState('manual')   // 'manual' | 'file'
  const [sqlText,   setSqlText]   = useState('')
  const [sqlFile,   setSqlFile]   = useState(null)
  const [isDragging,setIsDragging]= useState(false)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState(null)
  const fileRef = useRef(null)

  const pickFile = (incoming) => {
    const f = Array.from(incoming).find((f) =>
      SQL_EXTS.includes(f.name.slice(f.name.lastIndexOf('.')).toLowerCase())
    )
    if (f) setSqlFile(f)
  }

  const handleSubmit = async () => {
    setLoading(true); setError(null)
    try {
      const content = tab === 'manual' ? (sqlText.trim() || null) : null
      await createProcedure(procName.trim(), '', [], content)
      if (tab === 'file' && sqlFile) {
        await uploadFile('procedure', procName.trim(), sqlFile)
      }
      onSuccess()
    } catch (err) {
      setError(err.response?.data?.detail ?? err.message)
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.65)', zIndex: 100 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ width: 520, maxHeight: '88vh', background: '#161b22', border: '1px solid #30363d', borderRadius: 14, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

        <div className="flex items-center justify-between" style={{ padding: '16px 20px', borderBottom: '1px solid #30363d' }}>
          <div className="flex items-center gap-3">
            <span style={{ fontWeight: 700, fontSize: 15, color: '#e6edf3' }}>⚙️ הוסף פרוצדורה</span>
            <div className="flex gap-1.5">
              {[1, 2].map((s) => (
                <div key={s} style={{ width: 20, height: 20, borderRadius: '50%', background: step >= s ? '#7c6af7' : '#30363d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#fff', fontWeight: 700 }}>{s}</div>
              ))}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}><X size={16} /></button>
        </div>

        <div className="flex-1 overflow-y-auto" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {step === 1 ? (
            <div>
              <label style={{ fontSize: 12, color: '#8b949e', display: 'block', marginBottom: 6 }}>שם הפרוצדורה</label>
              <input autoFocus value={procName} onChange={(e) => setProcName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && procName.trim() && setStep(2)}
                placeholder="לדוגמה: validate_payment"
                style={{ width: '100%', background: '#21262d', border: '1px solid #30363d', borderRadius: 8, padding: '10px 14px', color: '#e6edf3', fontSize: 14, outline: 'none', boxSizing: 'border-box', direction: 'ltr', textAlign: 'left', fontFamily: 'monospace' }}
                onFocus={(e) => (e.target.style.borderColor = '#7c6af7')}
                onBlur={(e) => (e.target.style.borderColor = '#30363d')}
              />
            </div>
          ) : (
            <>
              {/* Tab selector */}
              <div className="flex gap-0" style={{ borderBottom: '1px solid #30363d', marginBottom: 4 }}>
                {[{ k: 'manual', l: 'הזן ידנית' }, { k: 'file', l: 'העלה קובץ' }].map(({ k, l }) => (
                  <button key={k} onClick={() => setTab(k)}
                    style={{ padding: '8px 18px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: tab === k ? '#7c6af7' : '#8b949e', fontWeight: tab === k ? 600 : 400, borderBottom: tab === k ? '2px solid #7c6af7' : '2px solid transparent', transition: 'all 0.15s' }}>
                    {l}
                  </button>
                ))}
              </div>

              {tab === 'manual' ? (
                <textarea value={sqlText} onChange={(e) => setSqlText(e.target.value)}
                  placeholder="-- הדבק את קוד ה-SQL כאן"
                  rows={12}
                  style={{ background: '#0d1117', border: '1px solid #30363d', borderRadius: 8, padding: '10px 14px', color: '#e6edf3', fontSize: 12, outline: 'none', resize: 'vertical', fontFamily: 'Courier New, monospace', width: '100%', boxSizing: 'border-box', direction: 'ltr', textAlign: 'left' }}
                  onFocus={(e) => (e.target.style.borderColor = '#7c6af7')}
                  onBlur={(e) => (e.target.style.borderColor = '#30363d')}
                />
              ) : (
                <div className="flex flex-col gap-3">
                  <div
                    onDrop={(e) => { e.preventDefault(); setIsDragging(false); pickFile(e.dataTransfer.files) }}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                    onDragLeave={() => setIsDragging(false)}
                    onClick={() => fileRef.current?.click()}
                    style={{ border: `2px dashed ${isDragging ? '#7c6af7' : '#30363d'}`, borderRadius: 10, padding: '28px 20px', textAlign: 'center', cursor: 'pointer', background: isDragging ? 'rgba(124,106,247,0.06)' : 'transparent', transition: 'all 0.15s' }}>
                    <Upload size={22} style={{ color: '#8b949e', margin: '0 auto 8px' }} />
                    <div style={{ fontSize: 13, color: '#e6edf3' }}>גרור קובץ SQL לכאן</div>
                    <div style={{ fontSize: 11, color: '#8b949e', marginTop: 4 }}>{SQL_EXTS.join(', ')}</div>
                  </div>
                  <input ref={fileRef} type="file" accept={SQL_EXTS.join(',')} style={{ display: 'none' }} onChange={(e) => pickFile(e.target.files)} />
                  {sqlFile && (
                    <div className="flex items-center gap-2" style={{ padding: '6px 10px', background: '#21262d', borderRadius: 7, border: '1px solid #30363d', fontSize: 12 }}>
                      <span>⚙️</span>
                      <span className="flex-1" style={{ color: '#e6edf3', direction: 'ltr', textAlign: 'left' }}>{sqlFile.name}</span>
                      <button onClick={() => setSqlFile(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}><Trash2 size={12} /></button>
                    </div>
                  )}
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
            <button onClick={() => procName.trim() && setStep(2)} disabled={!procName.trim()}
              style={{ background: procName.trim() ? '#7c6af7' : '#21262d', border: 'none', cursor: procName.trim() ? 'pointer' : 'not-allowed', color: procName.trim() ? '#fff' : '#8b949e', fontSize: 13, fontWeight: 600, padding: '7px 18px', borderRadius: 7 }}>
              המשך ←
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={loading}
              style={{ background: loading ? '#21262d' : '#7c6af7', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', color: loading ? '#8b949e' : '#fff', fontSize: 13, fontWeight: 600, padding: '7px 18px', borderRadius: 7 }}>
              {loading ? 'מוסיף…' : '✓ הוסף פרוצדורה'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
