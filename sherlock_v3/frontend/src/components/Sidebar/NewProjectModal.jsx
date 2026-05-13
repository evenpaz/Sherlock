import { useState } from 'react'
import { X, Check } from 'lucide-react'
import { createProject } from '../../api/client.js'
import MiniProjectSteps from './MiniProjectSteps.jsx'

export default function NewProjectModal({ onClose, onProjectCreated, onMiniProjectCreated }) {
  const [step,         setStep]         = useState(1)
  const [projectName,  setProjectName]  = useState('')
  const [addMini,      setAddMini]      = useState(false)
  const [loading,      setLoading]      = useState(false)
  const [error,        setError]        = useState(null)
  const [createdProj,  setCreatedProj]  = useState(null)

  const handleCreateProject = async () => {
    if (!projectName.trim()) return
    setLoading(true); setError(null)
    try {
      const proj = await createProject(projectName.trim())
      setCreatedProj(proj)
      if (!addMini) {
        onProjectCreated(proj)
        onClose()
      } else {
        setStep(2)
      }
    } catch (err) {
      setError(err.response?.data?.detail ?? err.message)
    } finally { setLoading(false) }
  }

  // Step 2+: delegate to MiniProjectSteps
  if (step === 2 && createdProj) {
    return (
      <MiniProjectSteps
        projectId={createdProj.id}
        title={`פרויקט "${createdProj.id}" נוצר — הוסף מיני-פרויקט`}
        onClose={onClose}
        onSuccess={(mp) => { onProjectCreated(createdProj); onMiniProjectCreated(createdProj.id, mp) }}
      />
    )
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.65)', zIndex: 100 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ width: 440, background: '#161b22', border: '1px solid #30363d', borderRadius: 14, overflow: 'hidden' }}>
        {/* Header */}
        <div className="flex items-center justify-between" style={{ padding: '16px 20px', borderBottom: '1px solid #30363d' }}>
          <span style={{ fontWeight: 700, fontSize: 15, color: '#e6edf3' }}>📁 פרויקט חדש</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8b949e', padding: 2 }}><X size={16} /></button>
        </div>

        {/* Content */}
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ fontSize: 12, color: '#8b949e', display: 'block', marginBottom: 6 }}>שם הפרויקט</label>
            <input
              autoFocus value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !loading && handleCreateProject()}
              placeholder="לדוגמה: Payment System"
              style={{ width: '100%', background: '#21262d', border: '1px solid #30363d', borderRadius: 8, padding: '10px 14px', color: '#e6edf3', fontSize: 14, outline: 'none', boxSizing: 'border-box', direction: 'rtl' }}
              onFocus={(e) => (e.target.style.borderColor = '#7c6af7')}
              onBlur={(e) => (e.target.style.borderColor = '#30363d')}
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer" style={{ fontSize: 13, color: '#e6edf3' }}>
            <div
              onClick={() => setAddMini(!addMini)}
              style={{ width: 18, height: 18, borderRadius: 4, border: `2px solid ${addMini ? '#7c6af7' : '#30363d'}`, background: addMini ? '#7c6af7' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, transition: 'all 0.15s' }}>
              {addMini && <Check size={12} color="#fff" />}
            </div>
            הוסף מיני-פרויקט עכשיו
          </label>

          {error && <p style={{ fontSize: 12, color: '#f85149' }}>⚠ {error}</p>}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3" style={{ padding: '14px 20px', borderTop: '1px solid #30363d' }}>
          <button onClick={onClose} style={{ background: 'none', border: '1px solid #30363d', cursor: 'pointer', color: '#8b949e', fontSize: 13, padding: '7px 14px', borderRadius: 7 }}>ביטול</button>
          <button
            onClick={handleCreateProject}
            disabled={!projectName.trim() || loading}
            style={{ background: projectName.trim() && !loading ? '#7c6af7' : '#21262d', border: 'none', cursor: projectName.trim() && !loading ? 'pointer' : 'not-allowed', color: projectName.trim() && !loading ? '#fff' : '#8b949e', fontSize: 13, fontWeight: 600, padding: '7px 18px', borderRadius: 7 }}>
            {loading ? 'יוצר…' : addMini ? 'המשך ←' : 'צור פרויקט'}
          </button>
        </div>
      </div>
    </div>
  )
}
