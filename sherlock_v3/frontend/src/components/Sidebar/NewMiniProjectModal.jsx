import MiniProjectSteps from './MiniProjectSteps.jsx'

export default function NewMiniProjectModal({ projectId, onClose, onSuccess }) {
  return (
    <MiniProjectSteps
      projectId={projectId}
      title={`📂 מיני-פרויקט חדש — ${projectId}`}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  )
}
