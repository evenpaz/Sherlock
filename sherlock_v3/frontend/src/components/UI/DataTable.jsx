/**
 * DataTable — reusable styled table component.
 *
 * Props:
 *   headers: string[]          — column header labels
 *   rows: (string | ReactNode)[][]  — row data arrays
 *   caption?: string           — optional caption below table
 */
export default function DataTable({ headers = [], rows = [], caption }) {
  return (
    <div
      style={{
        borderRadius: 10,
        border: '1px solid #30363d',
        overflow: 'hidden',
        overflowX: 'auto',
        maxWidth: '100%',
      }}
    >
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: 13,
          minWidth: headers.length * 120,
        }}
      >
        {/* Header */}
        <thead>
          <tr style={{ background: '#30363d' }}>
            {headers.map((h, i) => (
              <th
                key={i}
                style={{
                  padding: '10px 16px',
                  textAlign: 'right',
                  color: '#7c6af7',
                  fontWeight: 700,
                  fontSize: 11,
                  letterSpacing: '0.04em',
                  borderBottom: '1px solid #30363d',
                  whiteSpace: 'nowrap',
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>

        {/* Body */}
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={headers.length}
                style={{ padding: '20px 16px', textAlign: 'center', color: '#8b949e', fontSize: 13 }}
              >
                אין נתונים
              </td>
            </tr>
          ) : (
            rows.map((row, ri) => (
              <tr
                key={ri}
                style={{
                  background: ri % 2 === 0 ? '#21262d' : '#1a1f26',
                  transition: 'background 0.1s',
                  borderBottom: '1px solid #30363d',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#30363d')}
                onMouseLeave={(e) => (e.currentTarget.style.background = ri % 2 === 0 ? '#21262d' : '#1a1f26')}
              >
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    style={{ padding: '10px 16px', color: '#e6edf3', verticalAlign: 'top', lineHeight: 1.5 }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>

      {caption && (
        <div style={{ padding: '6px 14px', fontSize: 11, color: '#8b949e', background: '#161b22' }}>
          {caption}
        </div>
      )}
    </div>
  )
}
