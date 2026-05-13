import { useState, useEffect } from 'react'
import { Folder, FolderOpen, ChevronDown, ChevronLeft } from 'lucide-react'
import StatusBadge from '../UI/StatusBadge.jsx'

// ── Mini-project row inside expanded project ──────────────────────────────────
function MiniProjectRow({ mp, projectId, context, onSelect }) {
  const contextId = `${projectId}/${mp.id}`
  const isSelected = context?.type === 'mini_project' && context?.id === contextId

  return (
    <button
      onClick={() => onSelect({ type: 'mini_project', id: contextId, projectId, miniProjectId: mp.id, data: mp })}
      className="w-full flex items-center gap-2 text-right"
      style={{
        padding: '4px 10px 4px 28px', borderRadius: 6, border: 'none',
        background: isSelected ? 'rgba(124,106,247,0.12)' : 'transparent',
        borderRight: isSelected ? '2px solid #7c6af7' : '2px solid transparent',
        cursor: 'pointer', transition: 'background 0.12s',
      }}
      onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = '#21262d' }}
      onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
    >
      <span style={{ fontSize: 10, color: isSelected ? '#7c6af7' : '#30363d' }}>●</span>
      <span className="flex-1 truncate" style={{ fontSize: 12, color: isSelected ? '#e6edf3' : '#8b949e', fontWeight: isSelected ? 600 : 400 }}>
        {mp.name}
      </span>
      {mp.missing_info && <span title="חסר תיאור" style={{ fontSize: 10, color: '#d29922' }}>⚠</span>}
      <StatusBadge status={mp.status} small />
    </button>
  )
}

// ── ProjectCard ───────────────────────────────────────────────────────────────
export default function ProjectCard({ project, context, onSelect, onNewMiniProject }) {
  const isProjectSelected = context?.type === 'project' && context?.projectId === project.id
  const hasSelectedChild  = context?.type === 'mini_project' && context?.projectId === project.id
  const [expanded, setExpanded] = useState(isProjectSelected || hasSelectedChild)

  useEffect(() => {
    if (isProjectSelected || hasSelectedChild) setExpanded(true)
  }, [isProjectSelected, hasSelectedChild])

  const toggle = (e) => { e.stopPropagation(); setExpanded((v) => !v) }

  const incompleteCount = (project.mini_projects ?? []).filter((mp) => mp.status === 'incomplete').length

  return (
    <div className="rounded-lg mb-1 overflow-hidden sidebar-enter"
      style={{
        border: isProjectSelected ? '1px solid rgba(124,106,247,0.5)' : '1px solid transparent',
        background: isProjectSelected ? 'rgba(124,106,247,0.07)' : 'transparent',
        borderRight: isProjectSelected ? '3px solid #7c6af7' : '3px solid transparent',
        transition: 'all 0.15s',
      }}>

      {/* Project header */}
      <div
        onClick={() => onSelect({ type: 'project', id: project.id, projectId: project.id, data: project })}
        className="flex items-center gap-2 cursor-pointer select-none rounded-lg"
        style={{ padding: '7px 10px', transition: 'background 0.12s' }}
        onMouseEnter={(e) => { if (!isProjectSelected) e.currentTarget.style.background = '#21262d' }}
        onMouseLeave={(e) => { if (!isProjectSelected) e.currentTarget.style.background = 'transparent' }}
      >
        {expanded
          ? <FolderOpen size={14} style={{ color: '#7c6af7', flexShrink: 0 }} />
          : <Folder    size={14} style={{ color: '#8b949e', flexShrink: 0 }} />
        }
        <span className="flex-1 truncate font-medium" style={{ fontSize: 13, color: '#e6edf3' }}>
          {project.name}
        </span>
        {incompleteCount > 0 && <span style={{ fontSize: 10, color: '#d29922' }}>●</span>}
        <button onClick={toggle} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#8b949e' }}>
          {expanded ? <ChevronDown size={12} /> : <ChevronLeft size={12} />}
        </button>
      </div>

      {/* Mini-projects */}
      {expanded && (
        <div className="pb-1">
          {(project.mini_projects ?? []).length === 0 ? (
            <div style={{ padding: '2px 28px', fontSize: 11, color: '#8b949e' }}>אין מיני-פרויקטים</div>
          ) : (
            (project.mini_projects ?? []).map((mp) => (
              <MiniProjectRow key={mp.id} mp={mp} projectId={project.id} context={context} onSelect={onSelect} />
            ))
          )}
          {onNewMiniProject && (
            <button
              onClick={(e) => { e.stopPropagation(); onNewMiniProject(project.id) }}
              style={{
                display: 'block', width: 'calc(100% - 20px)', margin: '5px 10px 3px',
                padding: '4px 10px', background: 'transparent', cursor: 'pointer',
                border: '1px dashed #7c6af7', borderRadius: 6,
                color: '#7c6af7', fontSize: 12, textAlign: 'right',
                transition: 'background 0.15s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(124,106,247,0.08)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
              ＋ מיני-פרויקט
            </button>
          )}
        </div>
      )}
    </div>
  )
}
