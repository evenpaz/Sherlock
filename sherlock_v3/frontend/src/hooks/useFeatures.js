import { useState, useCallback } from 'react'
import { getSwaggerData, generateTestCases, exportTables, exportProcedures } from '../api/client.js'

const SUMMARIZE_PROMPTS = {
  mini_project: 'תן לי סיכום מקיף של המיני-פרויקט: הקשר עסקי, זרימת התהליך, נקודות קצה API, ותלויות.',
  project:      'תן לי סיכום של הפרויקט: מיני-פרויקטים, תלויות, וסטטוס שלמות.',
  tables:       'תן לי סיכום של כל הטבלאות: שמות, תיאורים, מספר עמודות, ולאיזה פרויקטים הן שייכות.',
  procedures:   'תן לי סיכום של כל הפרוצדורות: שמות, מה הן עושות, והטבלאות שהן משתמשות.',
}

function triggerDownload(blob, filename, mime) {
  const url = URL.createObjectURL(new Blob([blob], { type: mime }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default function useFeatures(chat) {
  const [loadingAction, setLoadingAction] = useState(null)

  const handleAction = useCallback(
    async (action, contextId, contextType, ...rest) => {
      const isExport = action === 'export-excel' || action === 'export-word'

      // Add user trigger bubble for non-export actions
      if (!isExport) {
        const labels = {
          summarize:    '📋 סיכום',
          swagger:      '🔗 מבנה API',
          tests:        '🧪 תרחישי בדיקה',
          presentation: '📊 מצגת',
        }
        chat.addSpecialMessage({
          id: Date.now(), role: 'user', type: 'text',
          content: labels[action] ?? action, timestamp: new Date(), isQuickAction: true,
        })
      }

      switch (action) {

        case 'summarize': {
          const prompt = SUMMARIZE_PROMPTS[contextType] ?? SUMMARIZE_PROMPTS.mini_project
          chat.send(prompt, contextId)
          break
        }

        case 'swagger': {
          setLoadingAction('swagger')
          const lid = Date.now() + 1
          chat.addSpecialMessage({ id: lid, role: 'assistant', type: 'loading', label: 'טוען מבנה API…', timestamp: new Date() })
          try {
            const data = await getSwaggerData(contextId)
            chat.updateMessage(lid, { type: 'swagger', data })
          } catch (err) {
            chat.updateMessage(lid, { type: 'text', content: `⚠ ${err.message}` })
          } finally { setLoadingAction(null) }
          break
        }

        case 'tests': {
          setLoadingAction('tests')
          const lid = Date.now() + 1
          chat.addSpecialMessage({ id: lid, role: 'assistant', type: 'loading', label: 'מייצר תרחישי בדיקה… (~20s)', timestamp: new Date() })
          try {
            const data = await generateTestCases(contextId)
            chat.updateMessage(lid, { type: 'tests', data: data.test_cases })
          } catch (err) {
            chat.updateMessage(lid, { type: 'text', content: `⚠ ${err.message}` })
          } finally { setLoadingAction(null) }
          break
        }

        case 'presentation': {
          const [style = 'technical'] = rest
          chat.addSpecialMessage({
            id: Date.now() + 1, role: 'assistant', type: 'presentation',
            projectId: contextId, projectName: contextId.split('/').pop(), style, timestamp: new Date(),
          })
          break
        }

        case 'export-excel': {
          setLoadingAction('export-excel')
          try {
            const resp = await exportTables()
            triggerDownload(resp.data, 'sherlock_tables.xlsx',
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
          } catch (err) {
            console.error('Export Excel failed:', err)
          } finally { setLoadingAction(null) }
          break
        }

        case 'export-word': {
          setLoadingAction('export-word')
          try {
            const resp = await exportProcedures()
            triggerDownload(resp.data, 'sherlock_procedures.docx',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
          } catch (err) {
            console.error('Export Word failed:', err)
          } finally { setLoadingAction(null) }
          break
        }

        default: break
      }
    },
    [chat]
  )

  return { loadingAction, handleAction }
}
