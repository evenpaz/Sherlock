import { useState, useRef } from 'react'
import { X, Upload, Trash2 } from 'lucide-react'
import { uploadFile } from '../../api/client.js'

const ALLOWED_EXTS = ['.txt', '.pdf', '.json', '.docx']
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

export default function UploadFilesModal({ contextId, onClose, onSuccess }) {
  const [files,      setFiles]      = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)
  const fileRef = useRef(null)

  const addFiles = (incoming) => {
    const valid = Array.from(incoming).filter((f) => ALLOWED_EXTS.includes(getExt(f.name)))
    setFiles((prev) => {
      const names = new Set(prev.map((f) => f.name))
      return [...prev, ...valid.filter((f) => !names.has(f.name))]
    })
  }

  const handleUpload = async () => {
    if (!files.length) return
    setLoading(true); setError(null)
    try {
      for (const f of files) await uploadFile('mini_project', contextId, f)
      onSuccess()
    } catch (err) {
      setError(err.response?.data?.detail ?? err.message)
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.65)', zIndex: 100 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ width: 460, background: '#161b22', border: '1px solid #30363d', borderRadius: 14, overflow: 'hidden' }}>

        <div className="flex items-center justify-between" style={{ padding: '16px 20px', borderBottom: '1px solid #30363d' }}>
          <span style={{ fontWeight: 700, fontSize: 15, color: '#e6edf3' }}>📎 הוסף קבצים</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}><X size={16} /></button>
        </div>

        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ fontSize: 12, color: '#8b949e', margin: 0 }}>מוסיף קבצים ל: <code style={{ color: '#7c6af7' }}>{contextId}</code></p>

          <div
            onDrop={(e) => { e.preventDefault(); setIsDragging(false); addFiles(e.dataTransfer.files) }}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
            onDragLeave={() => setIsDragging(false)}
            onClick={() => fileRef.current?.click()}
            style={{ border: `2px dashed ${isDragging ? '#7c6af7' : '#30363d'}`, borderRadius: 10, padding: '24px 20px', textAlign: 'center', cursor: 'pointer', background: isDragging ? 'rgba(124,106,247,0.06)' : 'transparent', transition: 'all 0.15s' }}>
            <Upload size={22} style={{ color: isDragging ? '#7c6af7' : '#8b949e', margin: '0 auto 8px' }} />
            <div style={{ fontSize: 13, color: isDragging ? '#7c6af7' : '#e6edf3', fontWeight: 500 }}>גרור קבצים לכאן</div>
            <div style={{ fontSize: 11, color: '#8b949e', marginTop: 4 }}>{ALLOWED_EXTS.join(', ')}</div>
          </div>
          <input ref={fileRef} type="file" multiple accept={ALLOWED_EXTS.join(',')} style={{ display: 'none' }} onChange={(e) => addFiles(e.target.files)} />

          {files.map((f, i) => {
            const { icon, label } = detectType(f.name)
            return (
              <div key={i} className="flex items-center gap-2"
                style={{ padding: '6px 10px', background: '#21262d', borderRadius: 7, border: '1px solid #30363d', fontSize: 12 }}>
                <span>{icon}</span>
                <span className="flex-1 truncate" style={{ color: '#e6edf3', direction: 'ltr', textAlign: 'left' }}>{f.name}</span>
                <span style={{ color: '#7c6af7', fontSize: 10, background: 'rgba(124,106,247,0.12)', padding: '1px 5px', borderRadius: 3 }}>{label}</span>
                <button onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}><Trash2 size={12} /></button>
              </div>
            )
          })}

          {error && <p style={{ fontSize: 12, color: '#f85149' }}>⚠ {error}</p>}
        </div>

        <div className="flex items-center gap-3 justify-end" style={{ padding: '14px 20px', borderTop: '1px solid #30363d' }}>
          <button onClick={onClose} style={{ background: 'none', border: '1px solid #30363d', cursor: 'pointer', color: '#8b949e', fontSize: 13, padding: '7px 14px', borderRadius: 7 }}>ביטול</button>
          <button onClick={handleUpload} disabled={!files.length || loading}
            style={{ background: files.length && !loading ? '#7c6af7' : '#21262d', border: 'none', cursor: files.length && !loading ? 'pointer' : 'not-allowed', color: files.length && !loading ? '#fff' : '#8b949e', fontSize: 13, fontWeight: 600, padding: '7px 18px', borderRadius: 7 }}>
            {loading ? 'מעלה…' : `העלה ${files.length ? `(${files.length})` : ''}`}
          </button>
        </div>
      </div>
    </div>
  )
}
