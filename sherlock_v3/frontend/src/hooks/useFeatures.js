import { useState, useCallback } from 'react'
import { getSwaggerData, generateTestCases } from '../api/client.js'

const SUMMARIZE_PROMPT =
  'תן לי סיכום מקיף של הפרויקט הזה: הקשר עסקי ומטרות, ארכיטקטורה טכנית, נקודות קצה API עיקריות, ותיעוד חסר אם קיים.'

export default function useFeatures(chat) {
  const [loadingAction, setLoadingAction] = useState(null)

  const handleAction = useCallback(
    async (action, project, ...args) => {
      if (!project && action !== 'summarize') return

      const triggerLabels = {
        summarize:    '📋 סכם את הפרויקט',
        swagger:      '🔗 הצג מבנה API',
        tests:        '🧪 צור תרחישי בדיקה',
        presentation: '📊 צור מצגת',
      }

      chat.addSpecialMessage({
        id: Date.now(),
        role: 'user',
        type: 'text',
        content: triggerLabels[action] ?? action,
        timestamp: new Date(),
        isQuickAction: true,
      })

      switch (action) {
        case 'summarize': {
          chat.send(SUMMARIZE_PROMPT, project?.id ?? null)
          break
        }

        case 'swagger': {
          setLoadingAction('swagger')
          const loadId = Date.now() + 1
          chat.addSpecialMessage({ id: loadId, role: 'assistant', type: 'loading', label: 'טוען מבנה API…', timestamp: new Date() })
          try {
            const data = await getSwaggerData(project.id)
            chat.updateMessage(loadId, { type: 'swagger', data })
          } catch (err) {
            chat.updateMessage(loadId, { type: 'text', content: `⚠ ${err.message}` })
          } finally {
            setLoadingAction(null)
          }
          break
        }

        case 'tests': {
          setLoadingAction('tests')
          const loadId = Date.now() + 1
          chat.addSpecialMessage({ id: loadId, role: 'assistant', type: 'loading', label: 'מייצר תרחישי בדיקה עם AI… (כ-20 שניות)', timestamp: new Date() })
          try {
            const data = await generateTestCases(project.id)
            chat.updateMessage(loadId, { type: 'tests', data: data.test_cases })
          } catch (err) {
            chat.updateMessage(loadId, { type: 'text', content: `⚠ ${err.message}` })
          } finally {
            setLoadingAction(null)
          }
          break
        }

        case 'presentation': {
          const [style = 'technical'] = args
          chat.addSpecialMessage({
            id: Date.now() + 1,
            role: 'assistant',
            type: 'presentation',
            projectId: project.id,
            projectName: project.name,
            style,
            timestamp: new Date(),
          })
          break
        }

        default: break
      }
    },
    [chat]
  )

  return { loadingAction, handleAction }
}
