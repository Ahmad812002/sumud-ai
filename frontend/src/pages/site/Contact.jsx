import { useEffect, useId, useRef, useState } from 'react'
import { Bug, Check, Copy, GitBranch, Mail } from 'lucide-react'
import Button from '../../components/ui/Button'
import Reveal from '../../components/ui/Reveal'
import { Container } from '../../components/ui/Layout'
import { CONTACT_EMAIL, GITHUB_ISSUES_URL } from '../../config/site'

const TOPICS = ['Feedback', 'Something is broken', 'Feature idea', 'My data', 'Partnership', 'Other']
const MAX_MESSAGE = 1500 // mailto links get unreliable past ~2,000 characters

/*
 * There is no message endpoint yet, so the form composes an email in the
 * visitor's own mail app instead of pretending to send. Copy-address is the
 * fallback for people who use webmail and have no mail app set up.
 */
function ContactForm() {
  const id = useId()
  const messageRef = useRef(null)
  const [topic, setTopic] = useState(TOPICS[0])
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const onSubmit = e => {
    e.preventDefault()
    if (message.trim().length < 10) {
      setError('Write a few words so we know how to help.')
      messageRef.current?.focus()
      return
    }
    const subject = `[Sumud] ${topic}`
    const body = `${message.trim()}${name.trim() ? `\n\n${name.trim()}` : ''}`
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  const field =
    'w-full rounded-[var(--r-md)] bg-surface px-4 text-[16px] text-fg shadow-[inset_0_0_0_1px_var(--hairline-strong)] outline-none transition-shadow placeholder:text-fg-3 focus:shadow-[inset_0_0_0_1.5px_var(--fg)]'

  return (
    <form onSubmit={onSubmit} noValidate className="card p-6 md:p-8">
      <fieldset>
        <legend className="text-[15px] font-semibold text-fg">What is it about?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {TOPICS.map(t => (
            <label key={t} className="cursor-pointer">
              <input
                type="radio"
                name={`${id}-topic`}
                value={t}
                checked={topic === t}
                onChange={() => setTopic(t)}
                className="peer sr-only"
              />
              <span className="inline-flex h-9 items-center rounded-full bg-sunken px-3.5 text-[14px] font-medium text-fg-2 transition-colors peer-checked:bg-fg peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fg">
                {t}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-7">
        <label htmlFor={`${id}-name`} className="text-[15px] font-semibold text-fg">
          Your name <span className="font-normal text-fg-3">(optional)</span>
        </label>
        <input
          id={`${id}-name`}
          type="text"
          autoComplete="name"
          value={name}
          onChange={e => setName(e.target.value)}
          className={`${field} mt-2 h-12`}
        />
      </div>

      <div className="mt-6">
        <div className="flex items-baseline justify-between">
          <label htmlFor={`${id}-message`} className="text-[15px] font-semibold text-fg">
            Message
          </label>
          <span className="tnum text-[12px] text-fg-3" aria-hidden="true">
            {message.length} / {MAX_MESSAGE}
          </span>
        </div>
        <textarea
          id={`${id}-message`}
          ref={messageRef}
          rows={6}
          maxLength={MAX_MESSAGE}
          value={message}
          onChange={e => {
            setMessage(e.target.value)
            if (error) setError('')
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-message-hint`}
          placeholder={topic === 'Something is broken' ? 'What did you do, what did you expect, and what happened instead?' : 'Tell us what’s on your mind.'}
          className={`${field} mt-2 resize-y py-3 leading-relaxed ${error ? 'shadow-[inset_0_0_0_1.5px_var(--brand-red)] focus:shadow-[inset_0_0_0_1.5px_var(--brand-red)]' : ''}`}
        />
        <p id={`${id}-message-hint`} role={error ? 'alert' : undefined} className={`mt-2 text-[13px] ${error ? 'text-brand-red' : 'text-fg-3'}`}>
          {error || 'Opens a ready-to-send email in your mail app. Nothing is sent until you press send there.'}
        </p>
      </div>

      <Button type="submit" size="lg" className="mt-7 w-full">
        <Mail aria-hidden="true" /> Write the email
      </Button>
    </form>
  )
}

function CopyEmail() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopied(true)
    } catch {
      window.location.href = `mailto:${CONTACT_EMAIL}`
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="btn btn-secondary btn-sm shrink-0"
      aria-live="polite"
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

export default function Contact() {
  return (
    <>
      <title>Contact · Sumud AI</title>
      <meta name="description" content="Feedback, bug reports, questions about your data: how to reach the Sumud team." />

      <Container className="grid gap-14 pb-24 pt-16 md:pb-32 md:pt-24 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <Reveal>
          <p className="t-label">Contact</p>
          <h1 className="t-display t-hero mt-5 max-w-[12ch]">Tell us what would help.</h1>
          <p className="t-lead mt-6 max-w-[30rem]">
            Sumud is built by a small team, and feedback from people in the middle of a job search shapes what we build
            next. We read everything.
          </p>

          <ul className="mt-12 space-y-3">
            <li className="card flex items-center gap-4 p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--r-md)] bg-sunken text-fg">
                <Mail size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-fg">Email</p>
                <a href={`mailto:${CONTACT_EMAIL}`} className="block truncate text-[14px] text-fg-2 underline decoration-hairline underline-offset-4 hover:text-fg">
                  {CONTACT_EMAIL}
                </a>
              </div>
              <CopyEmail />
            </li>
            <li>
              <a href={GITHUB_ISSUES_URL} target="_blank" rel="noreferrer" className="card group flex items-center gap-4 p-5 no-underline">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--r-md)] bg-sunken text-fg">
                  <GitBranch size={20} aria-hidden="true" />
                </span>
                <div className="flex-1">
                  <p className="text-[15px] font-semibold text-fg">GitHub issues</p>
                  <p className="text-[14px] text-fg-2">Bugs and feature requests, in public.</p>
                </div>
                <Bug size={18} className="text-fg-3 transition-colors group-hover:text-fg" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </Reveal>

        <Reveal delay={80}>
          <ContactForm />
        </Reveal>
      </Container>
    </>
  )
}
