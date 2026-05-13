import { useState } from 'react'
import { RefreshCw, Plus, Globe, ChevronDown, ChevronLeft, Folder, FolderOpen } from 'lucide-react'
import StatusBadge from '../UI/StatusBadge.jsx'

// ── Mini-project row ─────────────────────────────────────────────────────────
function MiniProjectItem({ mp, projectId, isSelected, onSelect }) {
  return (
    <button
      onClick={() => onSelect({
        type: 'mini_project',
        id: `${projectId}/${mp.id}`,
        projectId,
        miniProjectId: mp.id,
        data: mp,
      })}
      className="w-full flex items-center gap-2 text-right sidebar-enter"
      style={{
        padding: '4px 10px 4px 28px',
        borderRadius: 6,
        background: isSelected ? 'rgba(124,106,247,0.12)' : 'transparent',
        borderRight: isSelected ? '2px solid #7c6af7' : '2px solid transparent',
        cursor: 'pointer',
        border: 'none',
        transition: 'background 0.12s',
      }}
      onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = '#21262d' }}
      onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
    >
      <span style={{ fontSize: 10, color: isSelected ? '#7c6af7' : '#30363d' }}>●</span>
      <span className="flex-1 truncate" style={{ fontSize: 12, color: isSelected ? '#e6edf3' : '#8b949e' }}>
        {mp.name}
      </span>
      <StatusBadge status={mp.status} small />
    </button>
  )
}

// ── Project card ─────────────────────────────────────────────────────────────
function ProjectCard({ project, context, onSelect, onNewMiniProject }) {
  const isProjectSelected = context?.type === 'project' && context?.projectId === project.id
  const hasSelectedChild  = context?.type === 'mini_project' && context?.projectId === project.id
  const [open, setOpen]   = useState(isProjectSelected || hasSelectedChild)

  const toggle = (e) => { e.stopPropagation(); setOpen((v) => !v) }

  const incompleteCount = project.mini_projects?.filter(mp => mp.status === 'incomplete').length ?? 0

  return (
    <div className="mb-1">
      {/* Project header */}
      <div
        className="flex items-center gap-2 rounded-lg cursor-pointer select-none"
        style={{
          padding: '6px 10px',
          background: isProjectSelected ? 'rgba(124,106,247,0.07)' : 'transparent',
          borderRight: isProjectSelected ? '2px solid #7c6af7' : '2px solid transparent',
          transition: 'background 0.12s',
        }}
        onClick={() => onSelect({ type: 'project', id: project.id, projectId: project.id, data: project })}
        onMouseEnter={(e) => { if (!isProjectSelected) e.currentTarget.style.background = '#21262d' }}
        onMouseLeave={(e) => { if (!isProjectSelected) e.currentTarget.style.background = 'transparent' }}
      >
        {open
          ? <FolderOpen size={14} style={{ color: '#7c6af7', flexShrink: 0 }} />
          : <Folder    size={14} style={{ color: '#8b949e', flexShrink: 0 }} />
        }
        <span className="flex-1 truncate font-medium" style={{ fontSize: 13, color: '#e6edf3' }}>
          {project.name}
        </span>
        {incompleteCount > 0 && (
          <span style={{ fontSize: 10, color: '#d29922' }}>●</span>
        )}
        <button onClick={toggle} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#8b949e' }}>
          {open ? <ChevronDown size={12} /> : <ChevronLeft size={12} />}
        </button>
      </div>

      {/* Mini-projects */}
      {open && (
        <div className="flex flex-col gap-0.5 mt-0.5">
          {(project.mini_projects ?? []).map(mp => (
            <MiniProjectItem
              key={mp.id}
              mp={mp}
              projectId={project.id}
              isSelected={context?.type === 'mini_project' && context?.id === `${project.id}/${mp.id}`}
              onSelect={onSelect}
            />
          ))}
          {(project.mini_projects ?? []).length === 0 && (
            <div style={{ padding: '2px 28px', fontSize: 11, color: '#8b949e' }}>אין מיני-פרויקטים</div>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onNewMiniProject(project.id) }}
            style={{
              display: 'block',
              width: 'calc(100% - 20px)',
              margin: '5px 10px 3px',
              padding: '4px 10px',
              background: 'transparent',
              border: '1px dashed #7c6af7',
              borderRadius: 6,
              color: '#7c6af7',
              fontSize: 12,
              textAlign: 'right',
              cursor: 'pointer',
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(124,106,247,0.08)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            ＋ מיני-פרויקט
          </button>
        </div>
      )}
    </div>
  )
}

// ── Infrastructure item ───────────────────────────────────────────────────────
function InfraItem({ icon, label, badge, contextType, context, onSelect }) {
  const isSelected = context?.type === contextType
  return (
    <button
      onClick={() => onSelect({ type: contextType, id: contextType })}
      className="w-full flex items-center gap-2.5 rounded-lg transition-all"
      style={{
        padding: '7px 12px',
        background: isSelected ? 'rgba(124,106,247,0.1)' : 'transparent',
        borderRight: isSelected ? '2px solid #7c6af7' : '2px solid transparent',
        cursor: 'pointer',
        border: 'none',
        textAlign: 'right',
      }}
      onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = '#21262d' }}
      onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
    >
      <span style={{ fontSize: 15 }}>{icon}</span>
      <span className="flex-1 text-right" style={{ fontSize: 13, color: isSelected ? '#e6edf3' : '#8b949e', fontWeight: isSelected ? 600 : 400 }}>
        {label}
      </span>
      {badge > 0 && (
        <span style={{
          background: 'rgba(124,106,247,0.15)', color: '#7c6af7',
          padding: '1px 6px', borderRadius: 4, fontSize: 11, fontWeight: 600,
        }}>
          {badge}
        </span>
      )}
    </button>
  )
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
export default function Sidebar({ projects, tables, procedures, loading, context, onSelect, onRefresh, onNew, onNewMiniProject, onAddTable, onAddProcedure }) {
  const tableCount    = Object.keys(tables?.tables    ?? {}).length
  const procCount     = Object.keys(procedures?.procedures ?? {}).length
  const isGlobal      = !context

  return (
    <aside className="flex flex-col flex-shrink-0 overflow-hidden"
      style={{ width: 280, background: '#161b22', borderLeft: '1px solid #30363d' }}>

      {/* ── Global mode ── */}
      <div style={{ padding: '12px 12px 6px' }}>
        <button
          onClick={() => onSelect(null)}
          className="w-full flex flex-col items-start gap-0.5 rounded-xl transition-all"
          style={{
            padding: '9px 13px',
            background: isGlobal ? '#7c6af7' : '#21262d',
            border: isGlobal ? 'none' : '1px solid #30363d',
            cursor: 'pointer', textAlign: 'right',
          }}
          onMouseEnter={(e) => { if (!isGlobal) e.currentTarget.style.borderColor = '#7c6af7' }}
          onMouseLeave={(e) => { if (!isGlobal) e.currentTarget.style.borderColor = '#30363d' }}
        >
          <div className="flex items-center gap-2">
            <Globe size={14} style={{ color: isGlobal ? '#fff' : '#7c6af7' }} />
            <span style={{ fontWeight: 600, fontSize: 13, color: isGlobal ? '#fff' : '#e6edf3' }}>
              🌐 שיחה כללית
            </span>
          </div>
          <span style={{ fontSize: 11, color: isGlobal ? 'rgba(255,255,255,0.7)' : '#8b949e', paddingRight: 22 }}>
            חיפוש בכל התהליכים
          </span>
        </button>
      </div>

      {/* ── Projects section ── */}
      <div style={{ padding: '6px 12px 4px', borderTop: '1px solid #30363d' }}>
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 11, fontWeight: 600, color: '#8b949e', flex: 1 }}>📁 פרויקטים</span>
          <button onClick={onRefresh} title="רענן"
            className="transition-opacity hover:opacity-70"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#8b949e' }}>
            <RefreshCw size={11} />
          </button>
          <button onClick={onNew}
            className="flex items-center gap-1 font-medium transition-opacity hover:opacity-80"
            style={{ background: '#7c6af7', border: 'none', cursor: 'pointer', padding: '3px 9px', borderRadius: 6, fontSize: 11, color: '#fff' }}>
            <Plus size={10} /> חדש
          </button>
        </div>
      </div>

      {/* Project list */}
      <div className="flex-1 overflow-y-auto" style={{ padding: '4px 8px 8px' }}>
        {loading ? (
          <div className="text-center" style={{ padding: 24, fontSize: 12, color: '#8b949e' }}>טוען…</div>
        ) : projects.length === 0 ? (
          <div className="text-center" style={{ padding: 24, fontSize: 12, color: '#8b949e' }}>אין פרויקטים</div>
        ) : (
          projects.map(p => (
            <ProjectCard key={p.id} project={p} context={context} onSelect={onSelect} onNewMiniProject={onNewMiniProject} />
          ))
        )}
      </div>

      {/* ── Infrastructure section ── */}
      <div style={{ borderTop: '1px solid #30363d', padding: '6px 8px 8px' }}>
        <div className="flex items-center justify-between" style={{ padding: '4px 12px 4px' }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#8b949e' }}>🗄️ תשתית</span>
        </div>
        <InfraItem icon="📊" label="מבנה טבלאות" badge={tableCount}
          contextType="tables" context={context} onSelect={onSelect} />
        <InfraItem icon="⚙️" label="פרוצדורות" badge={procCount}
          contextType="procedures" context={context} onSelect={onSelect} />
      </div>

      {/* Footer */}
      <div style={{ padding: '6px 14px', borderTop: '1px solid #30363d', fontSize: 11, color: '#8b949e' }}>
        {projects.length} פרויקטים · {tableCount} טבלאות · שרלוק v3
      </div>
    </aside>
  )
}
