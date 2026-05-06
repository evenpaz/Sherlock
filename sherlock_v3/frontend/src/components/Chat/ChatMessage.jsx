import LoadingDots from '../UI/LoadingDots.jsx'
import SwaggerView from '../Features/SwaggerView.jsx'
import TestCasesTable from '../Features/TestCasesTable.jsx'
import PresentationBtn from '../Features/PresentationBtn.jsx'

/* ── Simple text renderer: code blocks + inline code ── */
function MessageContent({ content }) {
  if (!content) return null

  const segments = []
  const re = /```(\w*)\n?([\s\S]*?)```/g
  let last = 0, m

  while ((m = re.exec(content)) !== null) {
    if (m.index > last) segments.push({ t: 'text', v: content.slice(last, m.index) })
    segments.push({ t: 'code', v: m[2] })
    last = m.index + m[0].length
  }
  if (last < content.length) segments.push({ t: 'text', v: content.slice(last) })
  if (!segments.length) segments.push({ t: 'text', v: content })

  return segments.map((seg, i) => {
    if (seg.t === 'code') {
      return (
        <pre key={i} className="ltr" style={{
          background: '#0d1117', border: '1px solid #30363d', borderRadius: 6,
          padding: '10px 14px', overflowX: 'auto', fontSize: 12.5, lineHeight: 1.65,
          color: '#e6edf3', margin: '8px 0', fontFamily: 'monospace', textAlign: 'left',
        }}>
          <code>{seg.v}</code>
        </pre>
      )
    }
    const inline = seg.v.split(/`([^`\n]+)`/)
    return (
      <span key={i} style={{ whiteSpace: 'pre-wrap' }}>
        {inline.map((p, j) =>
          j % 2 === 1
            ? <code key={j} style={{ background: '#21262d', padding: '2px 5px', borderRadius: 3, fontFamily: 'monospace', fontSize: '0.88em', color: '#7c6af7' }}>{p}</code>
            : p
        )}
      </span>
    )
  })
}

/* ── Avatar ── */
function SherlockAvatar() {
  return (
    <div className="flex items-center justify-center font-bold flex-shrink-0 select-none" style={{
      width: 28, height: 28, borderRadius: '50%',
      background: 'linear-gradient(135deg,#7c6af7,#5a4dd4)', color: '#fff', fontSize: 13,
    }}>
      ש
    </div>
  )
}

/* ── Wrapper ── */
function AssistantWrapper({ children }) {
  return (
    <div className="flex items-start gap-2.5 msg-enter" style={{ marginBottom: 18 }}>
      <SherlockAvatar />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#7c6af7', marginBottom: 5 }}>שרלוק</div>
        {children}
      </div>
    </div>
  )
}

export default function ChatMessage({ message }) {
  /* User bubble — in RTL flex-start = visual right */
  if (message.role === 'user') {
    return (
      <div className="flex msg-enter" style={{ justifyContent: 'flex-start', marginBottom: 14 }}>
        <div style={{
          maxWidth: '68%',
          background: message.isQuickAction ? '#21262d' : '#7c6af7',
          border: message.isQuickAction ? '1px solid #30363d' : 'none',
          color: message.isQuickAction ? '#8b949e' : '#fff',
          padding: '9px 14px',
          borderRadius: '12px 4px 12px 12px',
          fontSize: 14, lineHeight: 1.6,
        }}>
          {message.content}
        </div>
      </div>
    )
  }

  if (message.type === 'loading') {
    return (
      <AssistantWrapper>
        <div style={{ background: '#21262d', borderRadius: '4px 12px 12px 12px', padding: '12px 16px' }}>
          <LoadingDots label={message.label} />
        </div>
      </AssistantWrapper>
    )
  }

  if (message.type === 'swagger') return <AssistantWrapper><SwaggerView data={message.data} /></AssistantWrapper>
  if (message.type === 'tests')   return <AssistantWrapper><TestCasesTable testCases={message.data} /></AssistantWrapper>
  if (message.type === 'presentation') {
    return (
      <AssistantWrapper>
        <PresentationBtn projectId={message.projectId} projectName={message.projectName} style={message.style} />
      </AssistantWrapper>
    )
  }

  /* Regular assistant text */
  return (
    <AssistantWrapper>
      <div style={{
        background: '#21262d', borderRadius: '4px 12px 12px 12px',
        padding: '10px 14px', fontSize: 14, lineHeight: 1.7,
        color: message.error ? '#f85149' : '#e6edf3',
      }}>
        <MessageContent content={message.content} />
        {message.streaming && <span className="cursor-stream" />}
      </div>
    </AssistantWrapper>
  )
}
