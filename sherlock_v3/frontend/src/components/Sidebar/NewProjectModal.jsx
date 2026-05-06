import { useState, useRef } from 'react'
import { X, Upload, Trash2, ArrowLeft, Check } from 'lucide-react'
import { createProject, uploadFile } from '../../api/client.js'

const ALLOWED_EXTS = ['.txt', '.pdf', '.json', '.docx']

const FILE_ICONS = { '.txt': '📄', '.pdf': '📋', '.json': '🔗', '.docx': '📊' }

function getExt(name) { return name.slice(name.lastIndexOf('.')).toLowerCase() }

export default function NewProjectModal({ onClose, onSuccess }) {
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [files, setFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  const addFiles = (incoming) => {
    const valid = Array.from(incoming).filter((f) => ALLOWED_EXTS.includes(getExt(f.name)))
    setFiles((prev) => {
      const names = new Set(prev.map((f) => f.name))
      return [...prev, ...valid.filter((f) => !names.has(f.name))]
    })
  }

  const onDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const handleSubmit = async () => {
    if (!name.trim()) return
    setLoading(true)
    setError(null)
    try {
      const project = await createProject(name.trim())
      for (const file of files) {
        await uploadFile(project.id, file)
      }
      onSuccess(project)
    } catch (err) {
      setError(err.response?.data?.detail ?? err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.65)', zIndex: 100 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex flex-col"
        style={{
          width: 480,
          maxHeight: '85vh',
          background: '#161b22',
          border: '1px solid #30363d',
          borderRadius: 14,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between flex-shrink-0"
          style={{ padding: '16px 20px', borderBottom: '1px solid #30363d' }}
        >
          <span style={{ fontWeight: 700, fontSize: 15, color: '#e6edf3' }}>
            {step === 1 ? '📁 תהליך חדש' : '📂 העלאת קבצים'}
          </span>
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              {[1, 2].map((s) => (
                <div
                  key={s}
                  style={{
                    width: 24, height: 24,
                    borderRadius: '50%',
                    background: step >= s ? '#7c6af7' : '#30363d',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, color: step >= s ? '#fff' : '#8b949e', fontWeight: 700,
                  }}
                >
                  {step > s ? <Check size={12} /> : s}
                </div>
              ))}
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto" style={{ padding: 20 }}>
          {step === 1 ? (
            <div className="flex flex-col gap-4">
              <div>
                <label style={{ fontSize: 12, color: '#8b949e', display: 'block', marginBottom: 6 }}>
                  שם התהליך החדש
                </label>
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && name.trim() && setStep(2)}
                  placeholder="לדוגמה: תהליך תשלומים"
                  style={{
                    width: '100%',
                    background: '#21262d',
                    border: '1px solid #30363d',
                    borderRadius: 8,
                    padding: '10px 14px',
                    color: '#e6edf3',
                    fontSize: 14,
                    outline: 'none',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#7c6af7')}
                  onBlur={(e) => (e.target.style.borderColor = '#30363d')}
                />
              </div>
              <p style={{ fontSize: 12, color: '#8b949e', lineHeight: 1.6 }}>
                בשלב הבא תוכל להעלות קבצי מפרט (TXT, PDF, JSON, DOCX).
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Drop zone */}
              <div
                onDrop={onDrop}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                onDragLeave={() => setIsDragging(false)}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${isDragging ? '#7c6af7' : '#30363d'}`,
                  borderRadius: 10,
                  padding: '28px 20px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: isDragging ? 'rgba(124,106,247,0.06)' : 'transparent',
                  transition: 'all 0.15s',
                }}
              >
                <Upload size={24} style={{ color: isDragging ? '#7c6af7' : '#8b949e', margin: '0 auto 10px' }} />
                <div style={{ fontSize: 13, color: isDragging ? '#7c6af7' : '#e6edf3', fontWeight: 500 }}>
                  גרור קבצים לכאן או לחץ לבחירה
                </div>
                <div style={{ fontSize: 11, color: '#8b949e', marginTop: 4 }}>
                  {ALLOWED_EXTS.join(', ')}
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ALLOWED_EXTS.join(',')}
                style={{ display: 'none' }}
                onChange={(e) => addFiles(e.target.files)}
              />

              {/* File list */}
              {files.length > 0 && (
                <div className="flex flex-col gap-1">
                  {files.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2"
                      style={{
                        padding: '7px 10px',
                        background: '#21262d',
                        borderRadius: 7,
                        border: '1px solid #30363d',
                        fontSize: 12,
                      }}
                    >
                      <span>{FILE_ICONS[getExt(f.name)] ?? '📄'}</span>
                      <span className="flex-1 truncate" style={{ color: '#e6edf3', direction: 'ltr', textAlign: 'left' }}>
                        {f.name}
                      </span>
                      <span style={{ color: '#8b949e', fontSize: 11 }}>
                        {(f.size / 1024).toFixed(0)} KB
                      </span>
                      <button
                        onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#8b949e' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {files.length === 0 && (
                <p style={{ fontSize: 12, color: '#8b949e', textAlign: 'center' }}>
                  אפשר לדלג על העלאה ולהוסיף קבצים מאוחר יותר.
                </p>
              )}
            </div>
          )}
          {error && <p style={{ fontSize: 12, color: '#f85149', marginTop: 8 }}>⚠ {error}</p>}
        </div>

        {/* Footer */}
        <div
          className="flex items-center gap-3 flex-shrink-0"
          style={{ padding: '14px 20px', borderTop: '1px solid #30363d' }}
        >
          {step === 2 && (
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-1.5 transition-opacity hover:opacity-70"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', fontSize: 13, padding: 0 }}
            >
              <ArrowLeft size={13} />
              חזור
            </button>
          )}
          <div className="flex-1" />
          <button
            onClick={onClose}
            style={{ background: 'none', border: '1px solid #30363d', cursor: 'pointer', color: '#8b949e', fontSize: 13, padding: '7px 14px', borderRadius: 7 }}
          >
            ביטול
          </button>
          {step === 1 ? (
            <button
              onClick={() => name.trim() && setStep(2)}
              disabled={!name.trim()}
              style={{
                background: name.trim() ? '#7c6af7' : '#21262d',
                border: 'none',
                cursor: name.trim() ? 'pointer' : 'not-allowed',
                color: name.trim() ? '#fff' : '#8b949e',
                fontSize: 13,
                fontWeight: 600,
                padding: '7px 18px',
                borderRadius: 7,
              }}
            >
              המשך ←
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading}
              style={{
                background: loading ? '#21262d' : '#7c6af7',
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                color: loading ? '#8b949e' : '#fff',
                fontSize: 13,
                fontWeight: 600,
                padding: '7px 18px',
                borderRadius: 7,
              }}
            >
              {loading ? 'יוצר…' : '✓ צור פרויקט'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
