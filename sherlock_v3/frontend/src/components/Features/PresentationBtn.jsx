import { useState } from 'react'
import { Download, Loader, CheckCircle } from 'lucide-react'
import { generatePresentation } from '../../api/client.js'

const STYLE_LABELS = { technical: 'טכנית', designed: 'מעוצבת' }

export default function PresentationBtn({ projectId, projectName, style = 'technical' }) {
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState(null)

  const handleDownload = async () => {
    setStatus('loading')
    setError(null)
    try {
      const response = await generatePresentation(projectId, style)
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      })
      const url = URL.createObjectURL(blob)
      const a = Object.assign(document.createElement('a'), {
        href: url,
        download: `${(projectName ?? 'Project').replace(/ /g, '_')}_Presentation.pptx`,
      })
      document.body.appendChild(a); a.click(); document.body.removeChild(a)
      URL.revokeObjectURL(url)
      setStatus('done')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }

  return (
    <div style={{ background: '#21262d', border: '1px solid #30363d', borderRadius: 10, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="flex items-center gap-2">
        <span style={{ fontSize: 16 }}>✅</span>
        <div>
          <div style={{ fontWeight: 600, fontSize: 13, color: '#e6edf3' }}>
            המצגת מוכנה — {STYLE_LABELS[style] ?? style}
          </div>
          <div style={{ fontSize: 11, color: '#8b949e', marginTop: 2 }}>
            5 שקופיות · כותרת · סקירה · ארכיטקטורה · API · צעדים הבאים
          </div>
        </div>
      </div>

      <button
        onClick={handleDownload}
        disabled={status === 'loading'}
        className="flex items-center gap-2 font-semibold transition-all"
        style={{
          padding: '9px 18px', borderRadius: 8, fontSize: 13,
          cursor: status === 'loading' ? 'not-allowed' : 'pointer',
          border: 'none',
          background: status === 'done' ? 'rgba(63,185,80,0.15)' : status === 'loading' ? '#21262d' : '#7c6af7',
          color: status === 'done' ? '#3fb950' : status === 'loading' ? '#8b949e' : '#fff',
          width: 'fit-content', transition: 'background 0.15s',
        }}
        onMouseEnter={(e) => { if (status === 'idle') e.currentTarget.style.background = '#6959d8' }}
        onMouseLeave={(e) => { if (status === 'idle') e.currentTarget.style.background = '#7c6af7' }}
      >
        {status === 'loading' ? <><Loader size={14} className="animate-spin-slow" /> מייצר עם AI…</>
        : status === 'done' ? <><CheckCircle size={14} /> הורד בהצלחה!</>
        : <><Download size={14} /> הורד PowerPoint</>
        }
      </button>

      {status === 'loading' && <div style={{ fontSize: 11, color: '#8b949e' }}>קורא ל-AI לחילוץ תוכן ובניית שקופיות… (כ-20–30 שניות)</div>}
      {status === 'error' && <div style={{ fontSize: 11, color: '#f85149' }}>⚠ {error}</div>}
    </div>
  )
}
