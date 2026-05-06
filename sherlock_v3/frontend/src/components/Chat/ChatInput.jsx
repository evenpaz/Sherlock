import { useState, useRef, useEffect } from 'react'
import { Send, Loader } from 'lucide-react'

export default function ChatInput({ onSend, disabled, isStreaming, placeholder }) {
  const [value, setValue] = useState('')
  const ref = useRef(null)

  useEffect(() => {
    const ta = ref.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'
  }, [value])

  const submit = () => {
    const t = value.trim()
    if (!t || disabled) return
    onSend(t)
    setValue('')
    ref.current?.focus()
  }

  const canSend = value.trim().length > 0 && !disabled

  return (
    <div
      className="flex items-end gap-3 flex-shrink-0"
      style={{ padding: '12px 20px', borderTop: '1px solid #30363d', background: '#161b22' }}
    >
      {/* Send button — on RIGHT in RTL (start side) */}
      <button
        onClick={submit}
        disabled={!canSend}
        className="flex items-center justify-center flex-shrink-0 transition-all"
        style={{
          width: 40, height: 40, borderRadius: 10,
          background: canSend ? '#7c6af7' : '#21262d',
          border: canSend ? 'none' : '1px solid #30363d',
          cursor: canSend ? 'pointer' : 'not-allowed',
          transition: 'background 0.15s',
        }}
        onMouseEnter={(e) => { if (canSend) e.currentTarget.style.background = '#6959d8' }}
        onMouseLeave={(e) => { if (canSend) e.currentTarget.style.background = '#7c6af7' }}
      >
        {isStreaming
          ? <Loader size={15} style={{ color: '#8b949e' }} className="animate-spin-slow" />
          : <Send size={15} style={{ color: canSend ? '#fff' : '#30363d', transform: 'scaleX(-1)' }} />
        }
      </button>

      <textarea
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }}
        disabled={disabled}
        placeholder={disabled ? 'שרלוק חושב…' : (placeholder ?? 'שאל שאלה…')}
        rows={1}
        style={{
          flex: 1,
          background: '#21262d',
          border: '1px solid #30363d',
          borderRadius: 10,
          padding: '10px 14px',
          color: '#e6edf3',
          fontSize: 14,
          resize: 'none',
          outline: 'none',
          fontFamily: 'Inter, sans-serif',
          lineHeight: 1.55,
          maxHeight: 120,
          overflowY: 'auto',
          direction: 'rtl',
          textAlign: 'right',
          transition: 'border-color 0.15s',
          opacity: disabled ? 0.7 : 1,
        }}
        onFocus={(e) => (e.target.style.borderColor = '#7c6af7')}
        onBlur={(e) => (e.target.style.borderColor = '#30363d')}
      />
    </div>
  )
}
