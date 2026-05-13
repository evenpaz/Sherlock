import { useState, useCallback, useRef } from 'react'

export default function useChat() {
  const [messages,    setMessages]    = useState([])
  const [isStreaming, setIsStreaming] = useState(false)
  const historyRef = useRef([])
  const idRef      = useRef(0)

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

  // contextId: "Payment_System/checkout" | "Payment_System" | "tables" | "procedures" | null (global)
  const send = useCallback(
    async (content, contextId) => {
      if (!content.trim() || isStreaming) return

      setMessages((prev) => [
        ...prev,
        { id: nextId(), role: 'user', type: 'text', content, timestamp: new Date() },
      ])

      const assistantId = nextId()
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: 'assistant', type: 'text', content: '', streaming: true, timestamp: new Date() },
      ])
      setIsStreaming(true)

      try {
        const response = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            context_id: contextId || null,
            message: content,
            conversation_history: historyRef.current.slice(-10),
          }),
        })

        if (!response.ok) throw new Error(`שגיאת שרת: ${response.status}`)

        const reader  = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = '', full = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            try {
              const ev = JSON.parse(line.slice(6).trim())
              if (ev.type === 'text') {
                full += ev.content
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, content: full } : m))
                )
              } else if (ev.type === 'error') throw new Error(ev.content)
            } catch { /* skip */ }
          }
        }

        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m))
        )
        historyRef.current = [
          ...historyRef.current,
          { role: 'user', content },
          { role: 'assistant', content: full },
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
