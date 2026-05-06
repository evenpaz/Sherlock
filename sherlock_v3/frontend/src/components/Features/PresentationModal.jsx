import { useState } from 'react'
import { X } from 'lucide-react'

const STYLES = [
  {
    key: 'technical',
    icon: '📐',
    title: 'טכנית',
    bullets: ['מינימליסטית', 'ממוקדת תוכן', 'מתאימה לצוות טכני'],
  },
  {
    key: 'designed',
    icon: '✨',
    title: 'מעוצבת',
    bullets: ['עיצוב גרפי', 'ויזואלי יותר', 'מתאימה להנהלה'],
  },
]

export default function PresentationModal({ project, onClose, onSubmit }) {
  const [selected, setSelected] = useState(null)

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.65)', zIndex: 100 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        style={{
          width: 460,
          background: '#161b22',
          border: '1px solid #30363d',
          borderRadius: 14,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between" style={{ padding: '16px 20px', borderBottom: '1px solid #30363d' }}>
          <span style={{ fontWeight: 700, fontSize: 15, color: '#e6edf3' }}>בחר סגנון מצגת</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}>
            <X size={16} />
          </button>
        </div>

        {/* Style cards */}
        <div className="flex gap-4" style={{ padding: 20 }}>
          {STYLES.map((s) => {
            const isSelected = selected === s.key
            return (
              <button
                key={s.key}
                onClick={() => setSelected(s.key)}
                className="flex-1 flex flex-col items-center gap-3 transition-all"
                style={{
                  padding: '20px 16px',
                  borderRadius: 10,
                  background: isSelected ? 'rgba(124,106,247,0.08)' : '#21262d',
                  border: isSelected ? '2px solid #7c6af7' : '2px solid #30363d',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.15s',
                }}
              >
                <span style={{ fontSize: 28 }}>{s.icon}</span>
                <span style={{ fontWeight: 700, fontSize: 14, color: isSelected ? '#7c6af7' : '#e6edf3' }}>{s.title}</span>
                <div className="flex flex-col gap-1 w-full">
                  {s.bullets.map((b) => (
                    <div key={b} style={{ fontSize: 11, color: '#8b949e', lineHeight: 1.5 }}>
                      {b}
                    </div>
                  ))}
                </div>
              </button>
            )
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 justify-end" style={{ padding: '14px 20px', borderTop: '1px solid #30363d' }}>
          <button
            onClick={onClose}
            style={{ background: 'none', border: '1px solid #30363d', cursor: 'pointer', color: '#8b949e', fontSize: 13, padding: '7px 14px', borderRadius: 7 }}
          >
            ביטול
          </button>
          <button
            onClick={() => selected && onSubmit(selected)}
            disabled={!selected}
            style={{
              background: selected ? '#7c6af7' : '#21262d',
              border: 'none',
              cursor: selected ? 'pointer' : 'not-allowed',
              color: selected ? '#fff' : '#8b949e',
              fontSize: 13, fontWeight: 600,
              padding: '7px 20px', borderRadius: 7,
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => { if (selected) e.currentTarget.style.background = '#6959d8' }}
            onMouseLeave={(e) => { if (selected) e.currentTarget.style.background = '#7c6af7' }}
          >
            צור מצגת
          </button>
        </div>
      </div>
    </div>
  )
}
