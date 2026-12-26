import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, Check, Copy, RotateCcw, Square } from 'lucide-react'
import { scrollBehavior } from '../lib/motion'
import { streamChat } from '../services/api'
import Button from '../components/ui/Button'
import ErrorNotice from '../components/feedback/ErrorNotice'
import { useToast } from '../components/app/toast-context'
import { readStored, writeStored } from '../lib/store'

const SUGGESTIONS = [
  'Which of my projects best shows leadership?',
  'Summarise my experience in three sentences.',
  'What should I highlight for a frontend role?',
  'Help me practise for an interview.',
]
const MAX_LENGTH = 4000 // same limit as ChatRequest in routers/chat.py

// Chats saved before accounts existed lived under one shared key. Move them to whoever signs in first.
function adoptOldHistory() {
  try {
    const old = JSON.parse(localStorage.getItem('chat_history'))
    localStorage.removeItem('chat_history')
    return Array.isArray(old) ? old.slice(1).filter(m => m.content) : [] // the first entry was a fixed greeting
  } catch {
    return []
  }
}

function CopyAnswer({ text }) {
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])
  const copy = () => navigator.clipboard.writeText(text).then(
    () => setCopied(true),
    () => toast({ tone: 'error', title: 'Your browser blocked copying', description: 'Select the answer and copy it yourself.' }),
  )
  return (
    <button type="button" onClick={copy} className="-ml-2 mt-1 inline-flex min-h-9 items-center gap-1.5 rounded-[var(--r-sm)] px-2 text-[13.5px] text-fg-3 hover:bg-sunken hover:text-fg pointer-coarse:min-h-11">
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

export default function Chat() {
  const id = useId()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { state, pathname } = useLocation()
  const listRef = useRef(null)
  const inputRef = useRef(null)
  const request = useRef(null)
  const [messages, setMessages] = useState(() => {
    const saved = readStored('chat', null) ?? adoptOldHistory()
    return Array.isArray(saved) ? saved : []
  })
  const [input, setInput] = useState(state?.ask ?? '')
  const [streaming, setStreaming] = useState(false)
  const [failure, setFailure] = useState(null)
  // Messages already on screen when the page opened should not animate in.
  const [historyLength] = useState(messages.length)

  // A question handed over by another page fills the box once; a reload should not bring it back.
  useEffect(() => {
    if (state?.ask) navigate(pathname, { replace: true, state: null })
  }, [state, navigate, pathname])

  useEffect(() => () => request.current?.abort(), [])

  useEffect(() => {
    if (!streaming) writeStored('chat', messages) // once per answer, not once per word
  }, [messages, streaming])

  // Follow the answer, unless the reader has scrolled up to read something else.
  const following = useRef(true)
  const [away, setAway] = useState(false)
  const toNewest = () => {
    following.current = true
    listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior: scrollBehavior() })
    listRef.current.focus({ preventScroll: true })
  }
  useEffect(() => {
    const list = listRef.current
    if (list && following.current) list.scrollTo({ top: list.scrollHeight, behavior: streaming ? 'auto' : scrollBehavior() })
  }, [messages, failure, streaming])

  // The box grows with its content, up to about six lines.
  useLayoutEffect(() => {
    const el = inputRef.current
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`
  }, [input])

  const ask = async (text, earlier) => {
    const controller = (request.current = new AbortController())
    following.current = true
    setFailure(null)
    setStreaming(true)
    setMessages([...earlier, { role: 'user', content: text }, { role: 'assistant', content: '' }])
    let answer = ''
    try {
      await streamChat({
        message: text,
        history: earlier.slice(-10),
        signal: controller.signal,
        onDelta: delta => {
          answer += delta
          setMessages(all => [...all.slice(0, -1), { role: 'assistant', content: answer }])
        },
      })
    } catch (err) {
      if (!controller.signal.aborted) setFailure({ error: err, text, earlier })
      // Keep a half-written answer if the reader stopped it; drop it if it broke, since retrying writes a new one.
      if (!controller.signal.aborted || !answer) setMessages(all => all.slice(0, -1))
    } finally {
      setStreaming(false)
    }
  }

  const send = () => {
    const text = input.trim()
    if (!text || streaming) return
    setInput('')
    ask(text, messages)
  }

  const clear = () => {
    const previous = messages
    setMessages([])
    setFailure(null)
    toast({ tone: 'info', title: 'Conversation cleared', action: { label: 'Undo', onClick: () => setMessages(previous) } })
  }

  return (
    <div className="absolute inset-x-0 bottom-[var(--app-bottom)] top-0 mx-auto flex w-full max-w-[820px] flex-col px-[var(--gutter)]">
      <title>Chat · Sumud AI</title>
      <header className="flex items-end justify-between gap-4 pb-4 pt-8 lg:pt-12">
        <div>
          <h1 className="t-display text-[clamp(1.875rem,1.5rem+1.2vw,2.5rem)]">Chat</h1>
          <p className="mt-2 text-[15.5px] text-fg-2">Ask about your own experience. Answers come from your documents.</p>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clear} disabled={streaming}><RotateCcw aria-hidden="true" /> Clear</Button>
        )}
      </header>

      <div
        ref={listRef}
        role="log"
        aria-label="Conversation"
        aria-busy={streaming}
        tabIndex={0}
        onScroll={e => {
          const el = e.currentTarget
          const below = el.scrollHeight - el.scrollTop - el.clientHeight
          following.current = below < 80
          setAway(below > 240)
        }}
        // relative: the hidden "You:" labels are absolutely positioned and would stretch the page otherwise
        className="relative -mx-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-4"
      >
        {!messages.length && (
          <ul className="flex min-h-full flex-col justify-end gap-2">
            {SUGGESTIONS.map(s => (
              <li key={s}>
                <button type="button" onClick={() => ask(s, [])} className="job-card !w-auto !px-4 !py-3 text-[15px] text-fg">{s}</button>
              </li>
            ))}
          </ul>
        )}
        <ol className="flex flex-col gap-5">
          {messages.map((msg, i) => {
            const mine = msg.role === 'user'
            const live = streaming && i === messages.length - 1
            return (
              <li key={i} className={`flex ${mine ? 'justify-end' : ''} ${i >= historyLength ? 'msg-new' : ''}`}>
                <div className={`whitespace-pre-wrap break-words text-[15.5px] leading-relaxed ${mine ? 'max-w-[85%] rounded-[18px] rounded-br-md bg-accent px-4 py-2.5 text-on-accent sm:max-w-[75%]' : 'max-w-[68ch] text-fg'}`}>
                  <span className="sr-only">{mine ? 'You: ' : 'Sumud: '}</span>
                  {msg.content}
                  {live && !msg.content && (
                    <span className="inline-flex items-center gap-1 py-1" role="status" aria-label="Looking through your documents">
                      {[0, 1, 2].map(dot => <span key={dot} className="typing-dot h-1.5 w-1.5 rounded-full bg-fg-3" />)}
                    </span>
                  )}
                  {!mine && !live && msg.content && <div className="whitespace-normal"><CopyAnswer text={msg.content} /></div>}
                </div>
              </li>
            )
          })}
        </ol>
        {failure && (
          <ErrorNotice
            className="mt-5"
            error={failure.error}
            title="The answer didn’t come through"
            onRetry={() => ask(failure.text, failure.earlier)}
          />
        )}
      </div>

      <form onSubmit={e => { e.preventDefault(); send() }} className="relative pb-4 pt-2 lg:pb-8">
        {away && (
          <button type="button" onClick={toNewest} className="absolute -top-12 left-1/2 inline-flex min-h-10 -translate-x-1/2 items-center whitespace-nowrap gap-2 rounded-full bg-surface px-4 text-[14px] font-medium text-fg shadow-[inset_0_0_0_1px_var(--hairline-strong),var(--elev-md)]">
            <ArrowDown size={15} aria-hidden="true" /> Newest message
          </button>
        )}
        <div className="flex items-end gap-2 rounded-[20px] bg-surface p-2 pl-4 shadow-[inset_0_0_0_1px_var(--hairline-strong),var(--elev-sm)] focus-within:shadow-[inset_0_0_0_1.5px_var(--accent),var(--elev-sm)]">
          <label htmlFor={`${id}-input`} className="sr-only">Message</label>
          <textarea
            id={`${id}-input`}
            ref={inputRef}
            rows={1}
            maxLength={MAX_LENGTH}
            className="max-h-[168px] flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-relaxed text-fg placeholder:text-fg-3 focus-visible:outline-none"
            placeholder="Ask about your experience, a role, an interview"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send()
              }
            }}
          />
          <button
            type={streaming ? 'button' : 'submit'}
            onClick={streaming ? () => request.current?.abort() : undefined}
            disabled={!streaming && !input.trim()}
            aria-label={streaming ? 'Stop answering' : 'Send message'}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-on-accent transition-[opacity,transform] duration-150 ease-[var(--ease-out)] active:scale-95 disabled:opacity-35"
          >
            {streaming ? <Square size={14} fill="currentColor" aria-hidden="true" /> : <ArrowUp size={18} strokeWidth={2.5} aria-hidden="true" />}
          </button>
        </div>
        <p className="mt-2 hidden text-center text-[13px] text-fg-3 sm:block">Enter to send, Shift and Enter for a new line. The AI can be wrong, so check what matters.</p>
      </form>
    </div>
  )
}
