const TYPE_ICONS = {
  business_spec:  '📄',
  technical_spec: '📋',
  api_collection: '🔗',
  other:          '📄',
}

export default function FileItem({ file }) {
  const icon = TYPE_ICONS[file.type] ?? '📄'
  return (
    <div
      className="flex items-center gap-2"
      style={{ padding: '3px 10px 3px 32px', fontSize: 12, color: '#8b949e' }}
      title={file.name}
    >
      <span style={{ fontSize: 11, flexShrink: 0 }}>{icon}</span>
      <span className="flex-1 truncate" style={{ direction: 'ltr', textAlign: 'left' }}>
        {file.name}
      </span>
      {file.version > 0 && (
        <span
          style={{
            background: 'rgba(124,106,247,0.12)',
            color: '#7c6af7',
            padding: '1px 5px',
            borderRadius: 4,
            fontSize: 10,
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          v{file.version}
        </span>
      )}
    </div>
  )
}
