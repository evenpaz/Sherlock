import { useState } from 'react'
import { ChevronDown, ChevronLeft } from 'lucide-react'

const METHOD_COLORS = {
  GET:    { bg: 'rgba(63,185,80,0.15)',   text: '#3fb950', border: 'rgba(63,185,80,0.4)'   },
  POST:   { bg: 'rgba(124,106,247,0.15)', text: '#7c6af7', border: 'rgba(124,106,247,0.4)' },
  PUT:    { bg: 'rgba(210,153,34,0.15)',  text: '#d29922', border: 'rgba(210,153,34,0.4)'  },
  PATCH:  { bg: 'rgba(210,153,34,0.15)',  text: '#d29922', border: 'rgba(210,153,34,0.4)'  },
  DELETE: { bg: 'rgba(248,81,73,0.15)',   text: '#f85149', border: 'rgba(248,81,73,0.4)'   },
}

function JsonBlock({ data }) {
  if (!data) return <span style={{ color: '#8b949e', fontSize: 12 }}>—</span>
  return (
    <pre className="ltr" style={{
      background: '#0d1117', border: '1px solid #30363d', borderRadius: 5,
      padding: '8px 10px', fontSize: 11.5, lineHeight: 1.6, color: '#e6edf3',
      overflowX: 'auto', margin: 0, textAlign: 'left',
    }}>
      {typeof data === 'string' ? data : JSON.stringify(data, null, 2)}
    </pre>
  )
}

function EndpointRow({ ep }) {
  const [open, setOpen] = useState(false)
  const [showMock, setShowMock] = useState(false)
  const c = METHOD_COLORS[ep.method] ?? METHOD_COLORS.GET
  const hasDetail = ep.requestBody || ep.responseExample

  return (
    <div style={{ borderBottom: '1px solid #30363d' }}>
      <div
        onClick={() => hasDetail && setOpen((v) => !v)}
        className="flex items-center gap-3"
        style={{ padding: '9px 14px', cursor: hasDetail ? 'pointer' : 'default', transition: 'background 0.12s', userSelect: 'none' }}
        onMouseEnter={(e) => { if (hasDetail) e.currentTarget.style.background = '#30363d' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
      >
        <span style={{ padding: '2px 7px', borderRadius: 4, fontSize: 11, background: c.bg, color: c.text, border: `1px solid ${c.border}`, fontWeight: 700, fontFamily: 'monospace', letterSpacing: '0.04em', flexShrink: 0 }}>
          {ep.method}
        </span>
        <code className="flex-1 ltr" style={{ fontSize: 13, color: '#e6edf3', textAlign: 'left' }}>{ep.path}</code>
        {ep.description && <span className="truncate" style={{ fontSize: 11, color: '#8b949e', maxWidth: 200 }}>{ep.description}</span>}
        {hasDetail && (
          <span style={{ color: '#8b949e', flexShrink: 0 }}>
            {open ? <ChevronDown size={13} /> : <ChevronLeft size={13} />}
          </span>
        )}
      </div>

      {open && (
        <div style={{ padding: '0 14px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {ep.requestBody && (
            <div>
              <div style={{ fontSize: 11, color: '#8b949e', marginBottom: 4, fontWeight: 600 }}>גוף הבקשה</div>
              <JsonBlock data={ep.requestBody} />
            </div>
          )}
          {ep.responseExample && (
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div style={{ fontSize: 11, color: '#8b949e', fontWeight: 600, flex: 1 }}>תגובה לדוגמה</div>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowMock((v) => !v) }}
                  style={{ fontSize: 11, color: '#7c6af7', background: 'rgba(124,106,247,0.1)', border: '1px solid rgba(124,106,247,0.3)', borderRadius: 4, padding: '2px 8px', cursor: 'pointer' }}
                >
                  {showMock ? '▼' : '▶'} תגובת Mock
                </button>
              </div>
              {showMock && <JsonBlock data={ep.responseExample} />}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function SwaggerView({ data }) {
  if (!data) return null
  const { collection_name, endpoints = [] } = data
  return (
    <div style={{ background: '#21262d', border: '1px solid #30363d', borderRadius: 10, overflow: 'hidden' }}>
      <div className="flex items-center gap-2" style={{ padding: '10px 14px', borderBottom: '1px solid #30363d', background: '#161b22' }}>
        <span style={{ fontSize: 14 }}>🔗</span>
        <span style={{ fontWeight: 600, fontSize: 13, color: '#e6edf3' }}>מבנה API — {collection_name}</span>
        <span style={{ marginRight: 'auto', fontSize: 11, background: 'rgba(124,106,247,0.12)', color: '#7c6af7', padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>
          {endpoints.length} נקודות קצה
        </span>
      </div>
      <div>
        {endpoints.length === 0
          ? <div style={{ padding: 20, fontSize: 13, color: '#8b949e', textAlign: 'center' }}>לא נמצאו נקודות קצה</div>
          : endpoints.map((ep, i) => <EndpointRow key={i} ep={ep} />)
        }
      </div>
    </div>
  )
}
