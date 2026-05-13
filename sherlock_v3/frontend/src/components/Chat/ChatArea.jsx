import { useState, useEffect, useRef } from 'react'
import { CheckCircle, AlertCircle, Table2, Cog, Plus } from 'lucide-react'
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
      <div style={{ fontSize: 13, color: '#8b949e', textAlign: 'center', maxWidth: 340 }}>שאל כל שאלה — שרלוק יזהה לאיזה תהליכים היא קשורה</div>
      <div className="flex flex-col gap-2 w-full" style={{ maxWidth: 420 }}>
        {SUGGESTED_GLOBAL.map((q) => (
          <button key={q} onClick={() => onSuggest(q)} className="text-right transition-all"
            style={{ padding: '9px 14px', background: '#21262d', border: '1px solid #30363d', borderRadius: 8, cursor: 'pointer', color: '#e6edf3', fontSize: 13 }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#7c6af7'; e.currentTarget.style.color = '#7c6af7' }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.color = '#e6edf3' }}>
            {q}
          </button>
        ))}
      </div>
    </div>
  )
}

function EmptyMessages({ context, onSuggest, onNewMiniProject }) {
  if (!context) return <EmptyGlobal onSuggest={onSuggest} />

  // Empty project — no mini-projects yet
  if (context.type === 'project' && (context.data?.mini_projects ?? []).length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 px-8">
        <div style={{ fontSize: 48, opacity: 0.4 }}>📂</div>
        <div style={{ fontWeight: 700, fontSize: 16, color: '#e6edf3' }}>הפרויקט ריק עדיין</div>
        <div style={{ fontSize: 13, color: '#8b949e', textAlign: 'center' }}>
          התחל על ידי הוספת מיני-פרויקט ראשון
        </div>
        {onNewMiniProject && (
          <button
            onClick={() => onNewMiniProject(context.projectId)}
            style={{
              padding: '9px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600,
              background: '#7c6af7', border: 'none', cursor: 'pointer', color: '#fff',
              marginTop: 4, transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#6959d8')}
            onMouseLeave={(e) => (e.currentTarget.style.background = '#7c6af7')}>
            ＋ הוסף מיני-פרויקט
          </button>
        )}
      </div>
    )
  }

  const hints = {
    mini_project: `שאל כל שאלה על ${context.miniProjectId ?? context.id}`,
    project:      `שאל על הפרויקט ${context.projectId}`,
    tables:       'שאל על מבנה הטבלאות, עמודות, ומה כל טבלה מייצגת',
    procedures:   'שאל על הפרוצדורות, הלוגיקה שלהן, והטבלאות שהן משתמשות',
  }
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3">
      <div style={{ fontSize: 32 }}>💬</div>
      <div style={{ fontSize: 14, color: '#e6edf3' }}>{hints[context.type] ?? 'שאל שאלה'}</div>
    </div>
  )
}

// ── Context header ────────────────────────────────────────────────────────────
function ContextHeader({ context, onAddTable, onAddProcedure, onUploadFiles }) {
  if (!context) return null

  const AddBtn = ({ onClick, label }) => (
    <button onClick={onClick}
      className="flex items-center gap-1 transition-all"
      style={{ background: 'rgba(124,106,247,0.12)', border: '1px solid rgba(124,106,247,0.35)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', color: '#7c6af7', fontSize: 12, fontWeight: 600 }}
      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(124,106,247,0.22)'}
      onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(124,106,247,0.12)'}>
      <Plus size={11} />{label}
    </button>
  )

  if (context.type === 'mini_project') {
    const mp = context.data ?? {}
    return (
      <div className="flex items-center gap-3 flex-shrink-0"
        style={{ padding: '10px 20px', borderBottom: '1px solid #30363d', background: '#161b22' }}>
        <div className="flex items-center justify-center flex-shrink-0"
          style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(124,106,247,0.15)', fontSize: 15 }}>📁</div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14, color: '#e6edf3' }}>
            {context.projectId} <span style={{ color: '#8b949e' }}>/</span> {context.miniProjectId}
          </div>
          <div style={{ fontSize: 11, color: '#8b949e' }}>{(mp.files ?? []).length} קבצים אינדקסו</div>
        </div>
        <div className="me-auto flex items-center gap-2">
          {mp.status === 'complete'
            ? <span className="flex items-center gap-1" style={{ fontSize: 12, color: '#3fb950' }}><CheckCircle size={12} /> מלא</span>
            : <span className="flex items-center gap-1" style={{ fontSize: 12, color: '#d29922' }}><AlertCircle size={12} /> חסר מידע</span>
          }
          <AddBtn onClick={onUploadFiles} label="הוסף קבצים" />
        </div>
      </div>
    )
  }

  if (context.type === 'project') {
    return (
      <div className="flex items-center gap-3 flex-shrink-0"
        style={{ padding: '10px 20px', borderBottom: '1px solid #30363d', background: '#161b22' }}>
        <span style={{ fontSize: 20 }}>📂</span>
        <div style={{ fontWeight: 600, fontSize: 14, color: '#e6edf3' }}>{context.projectId}</div>
        <div style={{ fontSize: 11, color: '#8b949e' }}>{(context.data?.mini_projects ?? []).length} מיני-פרויקטים</div>
      </div>
    )
  }

  if (context.type === 'tables') {
    return (
      <div className="flex items-center gap-3 flex-shrink-0"
        style={{ padding: '10px 20px', borderBottom: '1px solid #30363d', background: '#161b22' }}>
        <Table2 size={20} style={{ color: '#7c6af7' }} />
        <div style={{ fontWeight: 600, fontSize: 14, color: '#e6edf3' }}>מבנה טבלאות</div>
        <div className="me-auto"><AddBtn onClick={onAddTable} label="הוסף טבלה" /></div>
      </div>
    )
  }

  if (context.type === 'procedures') {
    return (
      <div className="flex items-center gap-3 flex-shrink-0"
        style={{ padding: '10px 20px', borderBottom: '1px solid #30363d', background: '#161b22' }}>
        <Cog size={20} style={{ color: '#7c6af7' }} />
        <div style={{ fontWeight: 600, fontSize: 14, color: '#e6edf3' }}>פרוצדורות</div>
        <div className="me-auto"><AddBtn onClick={onAddProcedure} label="הוסף פרוצדורה" /></div>
      </div>
    )
  }
  return null
}

// ── ChatArea ──────────────────────────────────────────────────────────────────
export default function ChatArea({
  context, messages, isStreaming, onSend, onAction, loadingAction,
  onAddTable, onAddProcedure, onUploadFiles, onNewMiniProject,
}) {
  const endRef          = useRef(null)
  const containerRef    = useRef(null)
  const [warningDismissed, setWarningDismissed] = useState(false)
  const [showPresModal,    setShowPresModal]    = useState(false)
  const [userScrolledUp,   setUserScrolledUp]   = useState(false)

  const scrollToBottom = () => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleScroll = () => {
    const el = containerRef.current
    if (!el) return
    const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    setUserScrolledUp(!isAtBottom)
  }

  // Auto-scroll on new message chunks only when user hasn't scrolled up
  useEffect(() => {
    if (!userScrolledUp) scrollToBottom()
  }, [messages])

  // Reset scroll state when context changes
  useEffect(() => {
    setWarningDismissed(false)
    setUserScrolledUp(false)
  }, [context?.id])

  const handleAction = (action) => {
    if (action === 'presentation') setShowPresModal(true)
    else onAction(action)
  }

  const mp         = context?.type === 'mini_project' ? (context.data ?? {}) : null
  const showWarn   = mp && mp.status === 'incomplete' && !warningDismissed
  const placeholder =
    !context                        ? 'שאל שאלה על כל התהליכים…' :
    context.type === 'mini_project' ? `שאל על ${context.miniProjectId}…` :
    context.type === 'tables'       ? 'שאל על מבנה הטבלאות…' :
    context.type === 'procedures'   ? 'שאל על הפרוצדורות…' : 'שאל שאלה…'

  return (
    <main className="flex-1 flex flex-col overflow-hidden" style={{ background: '#0d1117' }}>
      <ContextHeader context={context} onAddTable={onAddTable} onAddProcedure={onAddProcedure} onUploadFiles={onUploadFiles} />

      {/* Messages scroll area */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto"
        style={{ padding: '20px 20px 8px', position: 'relative' }}
      >
        {messages.length === 0
          ? <EmptyMessages context={context} onSuggest={onSend} onNewMiniProject={onNewMiniProject} />
          : messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
        }
        <div ref={endRef} />
      </div>

      {/* Scroll-to-bottom button — only while streaming and user scrolled up */}
      <div style={{ position: 'relative', height: 0 }}>
        <button
          onClick={() => { scrollToBottom(); setUserScrolledUp(false) }}
          style={{
            position: 'absolute',
            bottom: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: '#7c6af7',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 12px rgba(124,106,247,0.45)',
            opacity: userScrolledUp && isStreaming ? 1 : 0,
            pointerEvents: userScrolledUp && isStreaming ? 'auto' : 'none',
            transition: 'opacity 0.2s ease',
            zIndex: 10,
          }}
          title="גלול למטה"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3v10M3 9l5 5 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {showWarn && <WarningBanner missing={mp.missing ?? []} onDismiss={() => setWarningDismissed(true)} />}

      <QuickActions context={context} onAction={handleAction} disabled={isStreaming} loadingAction={loadingAction} />

      <ChatInput onSend={onSend} disabled={isStreaming} isStreaming={isStreaming} placeholder={placeholder} />

      {showPresModal && (
        <PresentationModal
          project={{ name: context?.miniProjectId ?? context?.id ?? '' }}
          onClose={() => setShowPresModal(false)}
          onSubmit={(style) => { setShowPresModal(false); onAction('presentation', style) }}
        />
      )}
    </main>
  )
}
