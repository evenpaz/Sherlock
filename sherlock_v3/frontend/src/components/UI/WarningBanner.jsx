import { X, AlertTriangle } from 'lucide-react'

export default function WarningBanner({ missing, onDismiss }) {
  return (
    <div
      className="flex items-start gap-2 mx-5 mb-2 rounded-l-lg"
      style={{
        padding: '8px 12px',
        borderRight: '3px solid #d29922',   /* RTL: start = right */
        background: 'rgba(210,153,34,0.08)',
        fontSize: 12,
      }}
    >
      <AlertTriangle size={13} style={{ color: '#d29922', flexShrink: 0, marginTop: 1 }} />
      <span style={{ color: '#d29922', flex: 1, lineHeight: 1.5 }}>
        <strong>חסר בפרויקט:</strong> {missing.join(', ')} — תשובות עשויות להיות חלקיות
      </span>
      <button
        onClick={onDismiss}
        className="flex-shrink-0 transition-opacity hover:opacity-70"
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#8b949e' }}
      >
        <X size={13} />
      </button>
    </div>
  )
}
