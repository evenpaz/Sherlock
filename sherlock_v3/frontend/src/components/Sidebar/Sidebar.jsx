import { RefreshCw, Plus, Globe } from 'lucide-react'
import ProjectCard from './ProjectCard.jsx'

export default function Sidebar({ projects, loading, selectedProject, mode, onGlobalMode, onSelect, onRefresh, onNew }) {
  const isGlobal = mode === 'global'

  return (
    <aside
      className="flex flex-col flex-shrink-0 overflow-hidden"
      style={{ width: 280, background: '#161b22', borderLeft: '1px solid #30363d' }}
    >
      {/* Global mode button */}
      <div style={{ padding: '12px 12px 8px' }}>
        <button
          onClick={onGlobalMode}
          className="w-full flex flex-col items-start gap-0.5 rounded-xl transition-all"
          style={{
            padding: '10px 14px',
            background: isGlobal ? '#7c6af7' : '#21262d',
            border: isGlobal ? 'none' : '1px solid #30363d',
            cursor: 'pointer',
            textAlign: 'right',
          }}
          onMouseEnter={(e) => { if (!isGlobal) e.currentTarget.style.borderColor = '#7c6af7' }}
          onMouseLeave={(e) => { if (!isGlobal) e.currentTarget.style.borderColor = '#30363d' }}
        >
          <div className="flex items-center gap-2">
            <Globe size={15} style={{ color: isGlobal ? '#fff' : '#7c6af7' }} />
            <span style={{ fontWeight: 600, fontSize: 13, color: isGlobal ? '#fff' : '#e6edf3' }}>
              🌐 שיחה כללית
            </span>
          </div>
          <span style={{ fontSize: 11, color: isGlobal ? 'rgba(255,255,255,0.75)' : '#8b949e', paddingRight: 22 }}>
            חיפוש בכל התהליכים
          </span>
        </button>
      </div>

      {/* Divider + header */}
      <div
        className="flex items-center gap-2"
        style={{ padding: '6px 12px 6px', borderTop: '1px solid #30363d', borderBottom: '1px solid #30363d' }}
      >
        <span style={{ fontSize: 12, fontWeight: 600, color: '#8b949e', flex: 1 }}>📁 פרויקטים</span>
        <button
          onClick={onRefresh}
          className="transition-opacity hover:opacity-70"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#8b949e' }}
          title="רענן"
        >
          <RefreshCw size={11} />
        </button>
        <button
          onClick={onNew}
          className="flex items-center gap-1 font-medium transition-opacity hover:opacity-80"
          style={{
            background: '#7c6af7',
            border: 'none',
            cursor: 'pointer',
            padding: '3px 9px',
            borderRadius: 6,
            fontSize: 11,
            color: '#fff',
          }}
        >
          <Plus size={10} />
          חדש
        </button>
      </div>

      {/* Project list */}
      <div className="flex-1 overflow-y-auto" style={{ padding: 8 }}>
        {loading ? (
          <div className="text-center" style={{ padding: 32, fontSize: 12, color: '#8b949e' }}>טוען פרויקטים…</div>
        ) : projects.length === 0 ? (
          <div className="text-center" style={{ padding: 32, fontSize: 12, color: '#8b949e' }}>אין פרויקטים</div>
        ) : (
          projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              isSelected={mode === 'project' && selectedProject?.id === p.id}
              onSelect={onSelect}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div
        style={{ padding: '8px 14px', borderTop: '1px solid #30363d', fontSize: 11, color: '#8b949e' }}
      >
        {projects.length} תהליכים · שרלוק v3
      </div>
    </aside>
  )
}
