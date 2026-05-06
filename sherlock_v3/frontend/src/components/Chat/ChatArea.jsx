import { useState, useEffect, useRef } from 'react'
import { CheckCircle, AlertCircle } from 'lucide-react'
import ChatMessage from './ChatMessage.jsx'
import ChatInput from './ChatInput.jsx'
import QuickActions from './QuickActions.jsx'
import WarningBanner from '../UI/WarningBanner.jsx'
import PresentationModal from '../Features/PresentationModal.jsx'

const SUGGESTED_GLOBAL = [
  'מה ההבדל בין תהליך התשלום לתהליך ההתחברות?',
  'איך מתבצע אימות משתמש במערכת?',
  'מהם כל נקודות הגישה ל-API?',
]

function EmptyGlobal({ onSuggest }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-5 px-8">
      <div style={{ fontSize: 52 }}>🌐</div>
      <div style={{ fontWeight: 700, fontSize: 17, color: '#e6edf3' }}>מצב חיפוש כללי</div>
      <div style={{ fontSize: 13, color: '#8b949e', textAlign: 'center', maxWidth: 340 }}>
        שאל כל שאלה — שרלוק יזהה לאיזה תהליכים היא קשורה
      </div>
      <div className="flex flex-col gap-2 w-full" style={{ maxWidth: 420 }}>
        {SUGGESTED_GLOBAL.map((q) => (
          <button
            key={q}
            onClick={() => onSuggest(q)}
            className="text-right transition-all"
            style={{
              padding: '9px 14px',
              background: '#21262d',
              border: '1px solid #30363d',
              borderRadius: 8,
              cursor: 'pointer',
              color: '#e6edf3',
              fontSize: 13,
              lineHeight: 1.5,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#7c6af7'; e.currentTarget.style.color = '#7c6af7' }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.color = '#e6edf3' }}
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  )
}

function EmptyProject({ project }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3">
      <div style={{ fontSize: 36 }}>💬</div>
      <div style={{ fontSize: 15, fontWeight: 600, color: '#e6edf3' }}>{project.name}</div>
      <div style={{ fontSize: 12, color: '#8b949e' }}>שאל כל שאלה על התהליך הזה</div>
    </div>
  )
}

export default function ChatArea({ mode, project, messages, isStreaming, onSend, onAction, loadingAction }) {
  const endRef = useRef(null)
  const [warningDismissed, setWarningDismissed] = useState(false)
  const [showPresModal, setShowPresModal] = useState(false)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])
  useEffect(() => { setWarningDismissed(false) }, [project?.id, mode])

  const handleAction = (action) => {
    if (action === 'presentation') {
      setShowPresModal(true)
    } else {
      onAction(action)
    }
  }

  const handlePresSend = (style) => {
    setShowPresModal(false)
    onAction('presentation', style)
  }

  const isGlobal = mode === 'global'
  const showEmpty = messages.length === 0
  const showWarning = !isGlobal && project?.status === 'incomplete' && !warningDismissed
  const showQuickActions = !isGlobal && project

  return (
    <main className="flex-1 flex flex-col overflow-hidden" style={{ background: '#0d1117' }}>
      {/* Project / Global header */}
      {!isGlobal && project && (
        <div
          className="flex items-center gap-3 flex-shrink-0"
          style={{ padding: '10px 20px', borderBottom: '1px solid #30363d', background: '#161b22' }}
        >
          <div className="flex items-center justify-center flex-shrink-0"
            style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(124,106,247,0.15)', fontSize: 16 }}>
            📁
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14, color: '#e6edf3' }}>{project.name}</div>
            <div style={{ fontSize: 11, color: '#8b949e' }}>{project.files.length} קבצים אינדקסו</div>
          </div>
          <div className="me-auto">
            {project.status === 'complete'
              ? <span className="flex items-center gap-1" style={{ fontSize: 12, color: '#3fb950' }}><CheckCircle size={12} /> מלא</span>
              : <span className="flex items-center gap-1" style={{ fontSize: 12, color: '#d29922' }}><AlertCircle size={12} /> חסר מידע</span>
            }
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto" style={{ padding: '20px 20px 8px' }}>
        {showEmpty
          ? isGlobal
            ? <EmptyGlobal onSuggest={(q) => onSend(q)} />
            : <EmptyProject project={project ?? { name: 'בחר פרויקט' }} />
          : messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
        }
        <div ref={endRef} />
      </div>

      {/* Warning banner */}
      {showWarning && <WarningBanner missing={project.missing} onDismiss={() => setWarningDismissed(true)} />}

      {/* Quick actions — project mode only */}
      {showQuickActions && (
        <QuickActions onAction={handleAction} disabled={isStreaming} loadingAction={loadingAction} />
      )}

      {/* Input */}
      <ChatInput
        onSend={onSend}
        disabled={isStreaming}
        isStreaming={isStreaming}
        placeholder={isGlobal ? 'שאל שאלה על כל התהליכים…' : `שאל על ${project?.name ?? ''}…`}
      />

      {/* Presentation modal */}
      {showPresModal && (
        <PresentationModal
          project={project}
          onClose={() => setShowPresModal(false)}
          onSubmit={handlePresSend}
        />
      )}
    </main>
  )
}
