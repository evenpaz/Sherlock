import { useState } from 'react'
import { Search } from 'lucide-react'
import Sidebar from './components/Sidebar/Sidebar.jsx'
import ChatArea from './components/Chat/ChatArea.jsx'
import NewProjectModal from './components/Sidebar/NewProjectModal.jsx'
import useProjects from './hooks/useProjects.js'
import useChat from './hooks/useChat.js'
import useFeatures from './hooks/useFeatures.js'

export default function App() {
  const [selectedProject, setSelectedProject] = useState(null)
  const [mode, setMode] = useState('global')           // 'global' | 'project'
  const [showNewModal, setShowNewModal] = useState(false)

  const { projects, loading: projectsLoading, refetch } = useProjects()
  const chat = useChat()
  const features = useFeatures(chat)

  const handleProjectSelect = (project) => {
    if (project.id !== selectedProject?.id || mode !== 'project') {
      setSelectedProject(project)
      setMode('project')
      chat.clear()
    }
  }

  const handleGlobalMode = () => {
    setMode('global')
    setSelectedProject(null)
    chat.clear()
  }

  const handleNewProjectSuccess = (project) => {
    setShowNewModal(false)
    refetch()
    handleProjectSelect(project)
  }

  const projectId = mode === 'project' ? selectedProject?.id : null

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ background: '#0d1117' }}>
      {/* ── Top bar ── */}
      <header
        className="flex items-center px-4 flex-shrink-0"
        style={{ height: 48, background: '#161b22', borderBottom: '1px solid #30363d' }}
      >
        <div className="flex items-center gap-2">
          <Search size={15} style={{ color: '#7c6af7' }} />
          <span className="font-bold text-sm" style={{ color: '#e6edf3', letterSpacing: '-0.01em' }}>
            שרלוק
          </span>
          <span
            className="text-xs font-semibold px-1.5 py-0.5 rounded"
            style={{ background: 'rgba(124,106,247,0.15)', color: '#7c6af7' }}
          >
            v3
          </span>
        </div>
        <span className="mr-4 text-xs" style={{ color: '#8b949e' }}>
          פלטפורמת בינת מפרטים
        </span>
        <div className="me-auto flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: '#3fb950' }} />
          <span className="text-xs" style={{ color: '#8b949e' }}>
            {mode === 'global' ? 'מצב גלובלי' : selectedProject?.name}
          </span>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          projects={projects}
          loading={projectsLoading}
          selectedProject={selectedProject}
          mode={mode}
          onGlobalMode={handleGlobalMode}
          onSelect={handleProjectSelect}
          onRefresh={refetch}
          onNew={() => setShowNewModal(true)}
        />
        <ChatArea
          mode={mode}
          project={selectedProject}
          messages={chat.messages}
          isStreaming={chat.isStreaming}
          onSend={(content) => chat.send(content, projectId)}
          onAction={(action, ...args) => features.handleAction(action, selectedProject, ...args)}
          loadingAction={features.loadingAction}
        />
      </div>

      {showNewModal && (
        <NewProjectModal
          onClose={() => setShowNewModal(false)}
          onSuccess={handleNewProjectSuccess}
        />
      )}
    </div>
  )
}
