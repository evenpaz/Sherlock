/**
 * Shared multi-step mini-project creation flow.
 * Steps: 1=Name, 2=Description, 3=Upload files
 * Used by NewMiniProjectModal and NewProjectModal (step 2+).
 */
import { useState, useRef } from 'react'
import { X, Upload, Trash2 } from 'lucide-react'
import { createMiniProject, uploadFile } from '../../api/client.js'

const ALLOWED_EXTS  = ['.txt', '.pdf', '.json', '.docx']
const FILE_TYPE_MAP = [
  { patterns: [/business/i, /biz/i, /עסקי/],          icon: '📄', label: 'מפרט עסקי' },
  { patterns: [/tech/i, /technical/i, /טכני/],         icon: '📋', label: 'מפרט טכני' },
  { patterns: [/postman/i, /collection/i, /\bapi\b/i], icon: '🔗', label: 'Postman/API' },
]
function detectType(name) {
  for (const { patterns, icon, label } of FILE_TYPE_MAP) {
    if (patterns.some((p) => p.test(name))) return { icon, label }
  }
  return { icon: '📄', label: 'קובץ אחר' }
}
function getExt(n) { return n.slice(n.lastIndexOf('.')).toLowerCase() }

export default function MiniProjectSteps({ projectId, title, onClose, onSuccess }) {
  const [step,        setStep]        = useState(1)
  const [name,        setName]        = useState('')
  const [description, setDescription] = useState('')
  const [skipDesc,    setSkipDesc]    = useState(false)
  const [files,       setFiles]       = useState([])
  const [isDragging,  setIsDragging]  = useState(false)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState(null)
  const fileRef = useRef(null)

  const addFiles = (incoming) => {
    const valid = Array.from(incoming).filter((f) => ALLOWED_EXTS.includes(getExt(f.name)))
    setFiles((prev) => {
      const names = new Set(prev.map((f) => f.name))
      return [...prev, ...valid.filter((f) => !names.has(f.name))]
    })
  }

  const handleSubmit = async (skipFiles = false) => {
    if (!name.trim()) return
    setLoading(true); setError(null)
    try {
      const desc = skipDesc ? null : (description.trim() || null)
      const mp   = await createMiniProject(projectId, name.trim(), desc)
      if (!skipFiles) {
        for (const f of files) {
          await uploadFile('mini_project', `${projectId}/${mp.id}`, f)
        }
      }
      onSuccess(mp)
    } catch (err) {
      setError(err.response?.data?.detail ?? err.message)
    } finally { setLoading(false) }
  }

  const STEP_LABELS = ['שם', 'תיאור', 'קבצים']

  return (
    <div className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.65)', zIndex: 100 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ width: 480, maxHeight: '88vh', background: '#161b22', border: '1px solid #30363d', borderRadius: 14, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <div className="flex items-center justify-between flex-shrink-0" style={{ padding: '16px 20px', borderBottom: '1px solid #30363d' }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: '#e6edf3' }}>{title ?? '📂 מיני-פרויקט חדש'}</span>
          <div className="flex items-center gap-3">
            {/* Step indicator */}
            <div className="flex gap-1.5">
              {STEP_LABELS.map((l, i) => (
                <div key={l} title={l} style={{ width: 22, height: 22, borderRadius: '50%', background: step > i + 1 ? '#3fb950' : step === i + 1 ? '#7c6af7' : '#30363d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#fff', fontWeight: 700 }}>
                  {step > i + 1 ? '✓' : i + 1}
                </div>
              ))}
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}><X size={16} /></button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto" style={{ padding: 20 }}>

          {step === 1 && (
            <div className="flex flex-col gap-3">
              <label style={{ fontSize: 12, color: '#8b949e' }}>שם המיני-פרויקט</label>
              <input
                autoFocus value={name} onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && name.trim() && setStep(2)}
                placeholder="לדוגמה: checkout"
                style={{ background: '#21262d', border: '1px solid #30363d', borderRadius: 8, padding: '10px 14px', color: '#e6edf3', fontSize: 14, outline: 'none', direction: 'rtl' }}
                onFocus={(e) => (e.target.style.borderColor = '#7c6af7')}
                onBlur={(e) => (e.target.style.borderColor = '#30363d')}
              />
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-3">
              <label style={{ fontSize: 12, color: '#8b949e' }}>תיאור קצר של המיני-פרויקט</label>
              <p style={{ fontSize: 11, color: '#8b949e', margin: 0 }}>תיאור זה יעזור לסוכן להבין את ההקשר</p>
              <textarea
                autoFocus value={description} onChange={(e) => setDescription(e.target.value)}
                placeholder="לדוגמה: תהליך הצ'קאוט ועיבוד תשלום"
                rows={4}
                style={{ background: '#21262d', border: '1px solid #30363d', borderRadius: 8, padding: '10px 14px', color: '#e6edf3', fontSize: 14, outline: 'none', resize: 'vertical', fontFamily: 'Inter, sans-serif', direction: 'rtl' }}
                onFocus={(e) => (e.target.style.borderColor = '#7c6af7')}
                onBlur={(e) => (e.target.style.borderColor = '#30363d')}
              />
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-3">
              <div
                onDrop={(e) => { e.preventDefault(); setIsDragging(false); addFiles(e.dataTransfer.files) }}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                onDragLeave={() => setIsDragging(false)}
                onClick={() => fileRef.current?.click()}
                style={{ border: `2px dashed ${isDragging ? '#7c6af7' : '#30363d'}`, borderRadius: 10, padding: '24px 20px', textAlign: 'center', cursor: 'pointer', background: isDragging ? 'rgba(124,106,247,0.06)' : 'transparent', transition: 'all 0.15s' }}>
                <Upload size={22} style={{ color: isDragging ? '#7c6af7' : '#8b949e', margin: '0 auto 8px' }} />
                <div style={{ fontSize: 13, color: isDragging ? '#7c6af7' : '#e6edf3', fontWeight: 500 }}>גרור קבצים לכאן או לחץ לבחירה</div>
                <div style={{ fontSize: 11, color: '#8b949e', marginTop: 4 }}>{ALLOWED_EXTS.join(', ')}</div>
              </div>
              <input ref={fileRef} type="file" multiple accept={ALLOWED_EXTS.join(',')} style={{ display: 'none' }} onChange={(e) => addFiles(e.target.files)} />

              {files.length > 0 && (
                <div className="flex flex-col gap-1">
                  {files.map((f, i) => {
                    const { icon, label } = detectType(f.name)
                    return (
                      <div key={i} className="flex items-center gap-2"
                        style={{ padding: '6px 10px', background: '#21262d', borderRadius: 7, border: '1px solid #30363d', fontSize: 12 }}>
                        <span>{icon}</span>
                        <span className="flex-1 truncate" style={{ color: '#e6edf3', direction: 'ltr', textAlign: 'left' }}>{f.name}</span>
                        <span style={{ color: '#7c6af7', fontSize: 10, background: 'rgba(124,106,247,0.12)', padding: '1px 5px', borderRadius: 3 }}>{label}</span>
                        <button onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#8b949e' }}><Trash2 size={12} /></button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {error && <p style={{ fontSize: 12, color: '#f85149', marginTop: 8 }}>⚠ {error}</p>}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-2 flex-shrink-0" style={{ padding: '14px 20px', borderTop: '1px solid #30363d' }}>
          {step > 1 && (
            <button onClick={() => setStep((s) => s - 1)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', fontSize: 13, padding: '7px 0' }}>← חזור</button>
          )}
          <div className="flex-1" />

          {step === 2 && (
            <button onClick={() => { setSkipDesc(true); setStep(3) }} style={{ background: 'none', border: '1px solid #30363d', cursor: 'pointer', color: '#8b949e', fontSize: 12, padding: '6px 12px', borderRadius: 7 }}>
              דלג (יסומן כחסר)
            </button>
          )}
          {step === 3 && (
            <button onClick={() => handleSubmit(true)} disabled={loading} style={{ background: 'none', border: '1px solid #30363d', cursor: 'pointer', color: '#8b949e', fontSize: 12, padding: '6px 12px', borderRadius: 7 }}>
              דלג על קבצים
            </button>
          )}

          <button onClick={onClose} style={{ background: 'none', border: '1px solid #30363d', cursor: 'pointer', color: '#8b949e', fontSize: 13, padding: '7px 14px', borderRadius: 7 }}>ביטול</button>

          <button
            onClick={() => {
              if (step < 3) setStep((s) => s + 1)
              else handleSubmit(false)
            }}
            disabled={(step === 1 && !name.trim()) || (step === 3 && loading)}
            style={{ background: '#7c6af7', border: 'none', cursor: 'pointer', color: '#fff', fontSize: 13, fontWeight: 600, padding: '7px 18px', borderRadius: 7, opacity: (step === 1 && !name.trim()) || loading ? 0.5 : 1 }}>
            {step < 3 ? 'המשך ←' : loading ? 'יוצר…' : '✓ צור מיני-פרויקט'}
          </button>
        </div>
      </div>
    </div>
  )
}
