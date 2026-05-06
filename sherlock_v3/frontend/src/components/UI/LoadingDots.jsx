export default function LoadingDots({ label }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <span style={{ fontSize: 12, color: '#8b949e' }}>{label}</span>}
      <div className="flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#7c6af7',
              animation: `bounceDot 1.4s ease-in-out ${i * 0.18}s infinite`,
            }}
          />
        ))}
      </div>
    </div>
  )
}
