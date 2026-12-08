import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { scrollBehavior } from '../lib/motion'
import { ArrowUp, RotateCcw } from 'lucide-react'
import { streamChatWithAi } from '../services/api'
import Button from '../components/ui/Button'
import { useToast } from '../components/app/toast-context'

const GREETING = { role: 'assistant', content: 'Hello! How can I help with your job search today?' }
const STORAGE_KEY = 'chat_history'
const SUGGESTIONS = [
  'Which of my projects best shows leadership?',
  'Summarise my experience in three sentences.',
  'What should I highlight for a frontend role?',
]

function readHistory() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : [GREETING]
  } catch {
    return [GREETING]
  }
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1 py-1" aria-label="Sumud is thinking">
      {[0, 1, 2].map(i => (
        <span key={i} className="typing-dot h-1.5 w-1.5 rounded-full bg-fg-3" />
      ))}
    </span>
  )
}

export default function Chat() {
  const id = useId()
  const { toast } = useToast()
  const listRef = useRef(null)
  const inputRef = useRef(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState(readHistory)
  // Messages already on screen when the page opened should not animate in.
  const [historyLength] = useState(() => messages.length)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
    } catch {
      // storage full or blocked: the conversation still works for this visit
    }
    const list = listRef.current
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: scrollBehavior() })
  }, [messages])

  // Composer grows with its content, up to about six lines.
  useLayoutEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`
  }, [input])

  const replaceLast = content =>
    setMessages(prev => {
      const next = [...prev]
      next[next.length - 1] = { role: 'assistant', content }
      return next
    })

  const handleSend = async () => {
    const text = input.trim()
    if (!text || loading) return

    setMessages(prev => [...prev, { role: 'user', content: text }, { role: 'assistant', content: '' }])
    setInput('')
    setLoading(true)

    try {
      await streamChatWithAi(
        text,
        delta =>
          setMessages(prev => {
            const next = [...prev]
            const last = next.length - 1
            next[last] = { ...next[last], content: next[last].content + delta }
            return next
          }),
        () => setLoading(false),
        error => {
          replaceLast(error || 'Sorry, streaming failed. Please try again.')
          setLoading(false)
        },
      )
    } catch (err) {
      console.error(err)
      replaceLast('Sorry, I couldn’t reach the Sumud server. Check that the backend is running and try again.')
      setLoading(false)
    }
  }

  const handleKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSend()
    }
  }

  // Clearing is instant, with a few seconds to undo instead of a confirm dialog.
  const clearHistory = () => {
    const previous = messages
    setMessages([GREETING])
    toast({
      tone: 'info',
      title: 'Conversation cleared',
      action: { label: 'Undo', onClick: () => setMessages(previous) },
    })
  }

  const onlyGreeting = messages.length === 1

  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--app-top)-var(--app-bottom))] w-full max-w-[860px] flex-col px-[var(--gutter)]">
      <header className="flex items-end justify-between gap-4 pb-4 pt-8 lg:pt-12">
        <div>
          <h1 className="t-display text-[clamp(1.875rem,1.5rem+1.2vw,2.5rem)]">Chat</h1>
          <p className="mt-1 text-[15px] text-fg-2">Answers come from your documents and name their source.</p>
        </div>
        {!onlyGreeting && (
          <Button variant="ghost" size="sm" onClick={clearHistory} disabled={loading}>
            <RotateCcw aria-hidden="true" /> Clear
          </Button>
        )}
      </header>

      {/* Conversation */}
      <div
        ref={listRef}
        role="log"
        aria-label="Conversation"
        aria-busy={loading}
        className="-mx-2 flex-1 overflow-y-auto overscroll-contain px-2 py-4"
      >
        <ol className="flex flex-col gap-4">
          {messages.map((msg, index) => {
            const mine = msg.role === 'user'
            const streaming = loading && index === messages.length - 1 && !mine
            return (
              <li key={index} className={`flex ${mine ? 'justify-end' : 'justify-start'} ${index >= historyLength ? 'msg-new' : ''}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-[18px] px-4 py-2.5 text-[15px] leading-relaxed sm:max-w-[75%] ${
                    mine ? 'rounded-br-md bg-fg text-bg' : 'rounded-bl-md bg-sunken text-fg'
                  }`}
                >
                  <span className="sr-only">{mine ? 'You: ' : 'Sumud: '}</span>
                  {msg.content || (streaming ? <TypingDots /> : null)}
                  {streaming && msg.content && <span className="caret ml-0.5 inline-block h-[1em] w-[2px] translate-y-[3px] bg-fg" aria-hidden="true" />}
                </div>
              </li>
            )
          })}
        </ol>

        {onlyGreeting && (
          <div className="mt-8">
            <p className="t-label mb-3">Try asking</p>
            <ul className="flex flex-col items-start gap-2">
              {SUGGESTIONS.map(s => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => {
                      setInput(s)
                      inputRef.current?.focus()
                    }}
                    className="rounded-full px-4 py-2 text-left text-[14.5px] text-fg-2 shadow-[inset_0_0_0_1px_var(--hairline-strong)] transition-colors hover:bg-sunken hover:text-fg"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={e => {
          e.preventDefault()
          handleSend()
        }}
        className="pb-4 pt-2 lg:pb-8"
      >
        <div className="flex items-end gap-2 rounded-[20px] bg-surface p-2 pl-4 shadow-[inset_0_0_0_1px_var(--hairline-strong),var(--elev-sm)] focus-within:shadow-[inset_0_0_0_1.5px_var(--fg),var(--elev-sm)]">
          <label htmlFor={`${id}-input`} className="sr-only">Message</label>
          <textarea
            id={`${id}-input`}
            ref={inputRef}
            rows={1}
            className="max-h-[168px] flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-relaxed text-fg outline-none placeholder:text-fg-3"
            placeholder="Ask about your experience, a role, an interview…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-describedby={`${id}-hint`}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-fg text-bg transition-[opacity,transform] duration-150 ease-[var(--ease-out)] active:scale-95 disabled:opacity-30"
          >
            <ArrowUp size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
        <p id={`${id}-hint`} className="mt-2 hidden text-center text-[12.5px] text-fg-3 sm:block">
          Enter to send · Shift + Enter for a new line
        </p>
      </form>
    </div>
  )
}
