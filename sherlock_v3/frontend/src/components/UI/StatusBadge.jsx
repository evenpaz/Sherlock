export default function StatusBadge({ status, small = false }) {
  const isComplete = status === 'complete'
  return (
    <span
      className="flex items-center gap-1 whitespace-nowrap flex-shrink-0"
      style={{ fontSize: small ? 10 : 11, color: isComplete ? '#3fb950' : '#d29922', fontWeight: 500 }}
    >
      <span style={{ fontSize: small ? 8 : 9 }}>●</span>
      {isComplete ? 'מלא' : 'חסר מידע'}
    </span>
  )
}
