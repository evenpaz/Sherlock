const ACTIONS_BY_CONTEXT = {
  project: [
    { key: 'summarize',    icon: '📋', label: 'סיכום פרויקט'   },
    { key: 'swagger',      icon: '🔗', label: 'כל ה-APIs'       },
    { key: 'presentation', icon: '📊', label: 'מצגת כללית'     },
  ],
  mini_project: [
    { key: 'summarize',    icon: '📋', label: 'סיכום'           },
    { key: 'swagger',      icon: '🔗', label: 'מבנה API'        },
    { key: 'tests',        icon: '🧪', label: 'תרחישי בדיקה'   },
    { key: 'presentation', icon: '📊', label: 'מצגת'           },
  ],
  tables: [
    { key: 'summarize',    icon: '📋', label: 'סיכום טבלאות'   },
    { key: 'export-excel', icon: '📥', label: 'ייצוא Excel'     },
  ],
  procedures: [
    { key: 'summarize',    icon: '📋', label: 'סיכום פרוצדורות' },
    { key: 'export-word',  icon: '📄', label: 'ייצוא Word'      },
  ],
}

export default function QuickActions({ context, onAction, disabled, loadingAction }) {
  const contextType = context?.type
  const actions = ACTIONS_BY_CONTEXT[contextType]
  if (!actions) return null   // global mode → no quick actions

  return (
    <div className="flex items-center gap-2 flex-wrap" style={{ padding: '6px 20px' }}>
      {actions.map(({ key, icon, label }) => {
        const isLoading = loadingAction === key
        return (
          <button
            key={key}
            onClick={() => !disabled && !isLoading && onAction(key)}
            disabled={disabled || isLoading}
            className="flex items-center gap-1.5 transition-all"
            style={{
              padding: '4px 13px', borderRadius: 20, fontSize: 12, fontWeight: 500,
              cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
              opacity: disabled && !isLoading ? 0.5 : 1,
              background: isLoading ? 'rgba(124,106,247,0.15)' : '#21262d',
              border: isLoading ? '1px solid rgba(124,106,247,0.5)' : '1px solid #30363d',
              color: isLoading ? '#7c6af7' : '#8b949e',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => { if (!disabled && !isLoading) { e.currentTarget.style.borderColor = '#7c6af7'; e.currentTarget.style.color = '#e6edf3' } }}
            onMouseLeave={(e) => { if (!isLoading) { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.color = '#8b949e' } }}
          >
            <span>{isLoading ? '⏳' : icon}</span>
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
