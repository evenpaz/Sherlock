import { useState, useEffect } from 'react'
import { Folder, FolderOpen, ChevronDown, ChevronLeft } from 'lucide-react'
import FileItem from './FileItem.jsx'
import StatusBadge from '../UI/StatusBadge.jsx'

export default function ProjectCard({ project, isSelected, onSelect }) {
  const [expanded, setExpanded] = useState(isSelected)

  useEffect(() => { if (isSelected) setExpanded(true) }, [isSelected])

  const handleClick = () => {
    onSelect(project)
    setExpanded(true)
  }

  const toggleExpand = (e) => {
    e.stopPropagation()
    setExpanded((v) => !v)
  }

  return (
    <div
      className="rounded-lg mb-1 overflow-hidden sidebar-enter"
      style={{
        border: isSelected ? '1px solid rgba(124,106,247,0.5)' : '1px solid transparent',
        background: isSelected ? 'rgba(124,106,247,0.07)' : 'transparent',
        borderRight: isSelected ? '3px solid #7c6af7' : '3px solid transparent',
        transition: 'all 0.15s',
      }}
    >
      <div
        onClick={handleClick}
        className="flex items-center gap-2 cursor-pointer select-none rounded-lg"
        style={{ padding: '7px 10px', transition: 'background 0.12s' }}
        onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = '#21262d' }}
        onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
      >
        {expanded
          ? <FolderOpen size={14} style={{ color: '#7c6af7', flexShrink: 0 }} />
          : <Folder size={14} style={{ color: '#8b949e', flexShrink: 0 }} />
        }
        <span className="flex-1 truncate font-medium" style={{ fontSize: 13, color: '#e6edf3' }}>
          {project.name}
        </span>
        <StatusBadge status={project.status} small />
        <button
          onClick={toggleExpand}
          className="flex-shrink-0"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#8b949e' }}
        >
          {expanded ? <ChevronDown size={12} /> : <ChevronLeft size={12} />}
        </button>
      </div>

      {expanded && (
        <div className="pb-1.5">
          {project.files.length === 0
            ? <div style={{ padding: '2px 32px', fontSize: 11, color: '#8b949e' }}>אין קבצים</div>
            : project.files.map((f) => <FileItem key={f.name} file={f} />)
          }
        </div>
      )}
    </div>
  )
}
