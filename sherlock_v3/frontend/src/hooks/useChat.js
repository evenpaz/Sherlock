import { useState, useCallback, useRef } from 'react'

export default function useChat() {
  const [messages, setMessages] = useState([])
  const [isStreaming, setIsStreaming] = useState(false)
  const historyRef = useRef([])
  const idRef = useRef(0)

  const nextId = () => ++idRef.current

  const clear = useCallback(() => {
    setMessages([])
    historyRef.current = []
  }, [])

  const addSpecialMessage = useCallback((msg) => {
    setMessages((prev) => [...prev, msg])
  }, [])

  const updateMessage = useCallback((id, updates) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)))
  }, [])

  const send = useCallback(
    async (content, projectId /* null = global mode */) => {
      if (!content.trim() || isStreaming) return

      const userMsg = {
        id: nextId(),
        role: 'user',
        type: 'text',
        content,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, userMsg])

      const assistantId = nextId()
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: 'assistant', type: 'text', content: '', streaming: true, timestamp: new Date() },
      ])
      setIsStreaming(true)

      const history = historyRef.current.slice(-10)

      try {
        const response = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project_id: projectId || null,
            message: content,
            conversation_history: history,
          }),
        })

        if (!response.ok) throw new Error(`שגיאת שרת: ${response.status}`)

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let fullContent = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            const raw = line.slice(6).trim()
            if (!raw) continue
            try {
              const event = JSON.parse(raw)
              if (event.type === 'text') {
                fullContent += event.content
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, content: fullContent } : m))
                )
              } else if (event.type === 'error') {
                throw new Error(event.content)
              }
            } catch { /* skip bad SSE lines */ }
          }
        }

        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m))
        )
        historyRef.current = [
          ...historyRef.current,
          { role: 'user', content },
          { role: 'assistant', content: fullContent },
        ]
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: `⚠ ${err.message}`, streaming: false, error: true }
              : m
          )
        )
      } finally {
        setIsStreaming(false)
      }
    },
    [isStreaming]
  )

  return { messages, isStreaming, send, clear, addSpecialMessage, updateMessage }
}
