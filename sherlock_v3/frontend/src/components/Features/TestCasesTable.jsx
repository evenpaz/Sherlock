import DataTable from '../UI/DataTable.jsx'

const PRIORITY_STYLE = {
  'גבוהה':  { color: '#f85149', bg: 'rgba(248,81,73,0.12)'  },
  'בינונית':{ color: '#d29922', bg: 'rgba(210,153,34,0.12)' },
  'נמוכה':  { color: '#3fb950', bg: 'rgba(63,185,80,0.12)'  },
  High:     { color: '#f85149', bg: 'rgba(248,81,73,0.12)'  },
  Medium:   { color: '#d29922', bg: 'rgba(210,153,34,0.12)' },
  Low:      { color: '#3fb950', bg: 'rgba(63,185,80,0.12)'  },
}

function exportCSV(testCases) {
  const headers = ['מזהה', 'תרחיש', 'קלט', 'פלט צפוי', 'עדיפות']
  const rows = testCases.map((tc) => [tc.id, tc.scenario, tc.input, tc.expectedOutput, tc.priority])
  const csv = [headers, ...rows]
    .map((row) => row.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: 'test-cases.csv' })
  document.body.appendChild(a); a.click(); document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default function TestCasesTable({ testCases = [] }) {
  const headers = ['מזהה', 'תרחיש', 'קלט', 'פלט צפוי', 'עדיפות']

  const rows = testCases.map((tc) => {
    const pri = PRIORITY_STYLE[tc.priority] ?? PRIORITY_STYLE['בינונית']
    return [
      <span style={{ color: '#7c6af7', fontWeight: 600, fontFamily: 'monospace' }}>{tc.id}</span>,
      tc.scenario,
      <span style={{ color: '#8b949e' }}>{tc.input}</span>,
      <span style={{ color: '#8b949e' }}>{tc.expectedOutput}</span>,
      <span style={{ background: pri.bg, color: pri.color, padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}>
        {tc.priority}
      </span>,
    ]
  })

  return (
    <div style={{ background: '#21262d', border: '1px solid #30363d', borderRadius: 10, overflow: 'hidden' }}>
      {/* Header */}
      <div className="flex items-center justify-between" style={{ padding: '10px 14px', borderBottom: '1px solid #30363d', background: '#161b22' }}>
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>🧪</span>
          <span style={{ fontWeight: 600, fontSize: 13, color: '#e6edf3' }}>תרחישי בדיקה</span>
          <span style={{ fontSize: 11, background: 'rgba(124,106,247,0.12)', color: '#7c6af7', padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>
            {testCases.length}
          </span>
        </div>
        <button
          onClick={() => exportCSV(testCases)}
          className="flex items-center gap-1.5 transition-opacity hover:opacity-80"
          style={{ background: '#30363d', border: '1px solid #8b949e', borderRadius: 6, padding: '4px 10px', color: '#e6edf3', fontSize: 11, fontWeight: 500, cursor: 'pointer' }}
        >
          ⬇ ייצוא CSV
        </button>
      </div>
      <DataTable headers={headers} rows={rows} />
    </div>
  )
}
