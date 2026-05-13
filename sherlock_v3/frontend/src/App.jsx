import { useState } from 'react'
import { Search } from 'lucide-react'
import Sidebar from './components/Sidebar/Sidebar.jsx'
import ChatArea from './components/Chat/ChatArea.jsx'
import NewProjectModal from './components/Sidebar/NewProjectModal.jsx'
import NewMiniProjectModal from './components/Sidebar/NewMiniProjectModal.jsx'
import AddTableModal from './components/Sidebar/AddTableModal.jsx'
import AddProcedureModal from './components/Sidebar/AddProcedureModal.jsx'
import UploadFilesModal from './components/Sidebar/UploadFilesModal.jsx'
import useProjects from './hooks/useProjects.js'
import useChat from './hooks/useChat.js'
import useFeatures from './hooks/useFeatures.js'

export default function App() {
  const [context, setContext] = useState(null)

  // Modal states
  const [newProjectOpen,     setNewProjectOpen]     = useState(false)
  const [newMiniProjectFor,  setNewMiniProjectFor]  = useState(null)  // projectId string | null
  const [addTableOpen,       setAddTableOpen]        = useState(false)
  const [addProcedureOpen,   setAddProcedureOpen]    = useState(false)
  const [uploadFilesFor,     setUploadFilesFor]      = useState(null)  // contextId string | null

  const { projects, tables, procedures, loading, refetch } = useProjects()
  const chat     = useChat()
  const features = useFeatures(chat)

  // ── Context selection ────────────────────────────────────────────────────
  const selectContext = (newCtx) => {
    if (newCtx?.id !== context?.id) {
      setContext(newCtx)
      chat.clear()
    }
  }

  // contextId sent to the chat endpoint
  const chatContextId =
    !context                        ? null          :
    context.type === 'mini_project' ? context.id    :
    context.type === 'project'      ? context.id    :
    context.type === 'tables'       ? 'tables'      :
    context.type === 'procedures'   ? 'procedures'  : null

  const contextType = context?.type ?? 'global'

  // ── After-creation callbacks ─────────────────────────────────────────────
  const onProjectCreated = (proj) => {
    refetch()
    selectContext({ type: 'project', id: proj.id, projectId: proj.id, data: proj })
  }

  const onMiniProjectCreated = (projectId, mp) => {
    refetch()
    selectContext({
      type: 'mini_project',
      id: `${projectId}/${mp.id}`,
      projectId,
      miniProjectId: mp.id,
      data: mp,
    })
  }

  const onTableCreated  = () => refetch()
  const onProcCreated   = () => refetch()
  const onFilesUploaded = () => refetch()

  const headerLabel =
    !context                        ? 'מצב גלובלי' :
    context.type === 'mini_project' ? `${context.projectId} / ${context.miniProjectId}` :
    context.type === 'project'      ? context.projectId :
    context.type === 'tables'       ? 'מבנה טבלאות' :
    context.type === 'procedures'   ? 'פרוצדורות' : 'מצב גלובלי'

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ background: '#0d1117' }}>
      {/* Top bar */}
      <header className="flex items-center px-4 flex-shrink-0"
        style={{ height: 48, background: '#161b22', borderBottom: '1px solid #30363d' }}>
        <div className="flex items-center gap-2">
          <Search size={15} style={{ color: '#7c6af7' }} />
          <span className="font-bold text-sm" style={{ color: '#e6edf3' }}>שרלוק</span>
          <span className="text-xs font-semibold px-1.5 py-0.5 rounded"
            style={{ background: 'rgba(124,106,247,0.15)', color: '#7c6af7' }}>v3</span>
        </div>
        <span className="mr-4 text-xs" style={{ color: '#8b949e' }}>פלטפורמת בינת מפרטים</span>
        <div className="me-auto flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: '#3fb950' }} />
          <span className="text-xs" style={{ color: '#8b949e' }}>{headerLabel}</span>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          projects={projects}
          tables={tables}
          procedures={procedures}
          loading={loading}
          context={context}
          onSelect={selectContext}
          onRefresh={refetch}
          onNew={() => setNewProjectOpen(true)}
          onNewMiniProject={(projectId) => setNewMiniProjectFor(projectId)}
          onAddTable={() => setAddTableOpen(true)}
          onAddProcedure={() => setAddProcedureOpen(true)}
        />
        <ChatArea
          context={context}
          messages={chat.messages}
          isStreaming={chat.isStreaming}
          onSend={(content) => chat.send(content, chatContextId)}
          onAction={(action, ...args) =>
            features.handleAction(action, chatContextId, contextType, ...args)
          }
          loadingAction={features.loadingAction}
          onAddTable={() => setAddTableOpen(true)}
          onAddProcedure={() => setAddProcedureOpen(true)}
          onUploadFiles={() => setUploadFilesFor(chatContextId)}
          onNewMiniProject={(projectId) => setNewMiniProjectFor(projectId)}
        />
      </div>

      {/* Modals */}
      {newProjectOpen && (
        <NewProjectModal
          onClose={() => setNewProjectOpen(false)}
          onProjectCreated={onProjectCreated}
          onMiniProjectCreated={onMiniProjectCreated}
        />
      )}
      {newMiniProjectFor && (
        <NewMiniProjectModal
          projectId={newMiniProjectFor}
          onClose={() => setNewMiniProjectFor(null)}
          onSuccess={(mp) => { setNewMiniProjectFor(null); onMiniProjectCreated(newMiniProjectFor, mp) }}
        />
      )}
      {addTableOpen && (
        <AddTableModal
          onClose={() => setAddTableOpen(false)}
          onSuccess={() => { setAddTableOpen(false); onTableCreated() }}
        />
      )}
      {addProcedureOpen && (
        <AddProcedureModal
          onClose={() => setAddProcedureOpen(false)}
          onSuccess={() => { setAddProcedureOpen(false); onProcCreated() }}
        />
      )}
      {uploadFilesFor && (
        <UploadFilesModal
          contextId={uploadFilesFor}
          onClose={() => setUploadFilesFor(null)}
          onSuccess={() => { setUploadFilesFor(null); onFilesUploaded() }}
        />
      )}
    </div>
  )
}
