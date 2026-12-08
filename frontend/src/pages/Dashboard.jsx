import { useCallback, useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Briefcase, Check, FileUp, MessageSquare, RefreshCw, WifiOff } from 'lucide-react'
import { getRecordsCount, getPreferences } from '../services/api'
import AppPage from '../components/app/AppPage'
import Button from '../components/ui/Button'
import { useToast } from '../components/app/toast-context'

const actions = [
  { to: '/app/scorer', icon: Briefcase, title: 'Score a job', body: 'Paste a job post, get a fit score and a letter.' },
  { to: '/app/chat', icon: MessageSquare, title: 'Ask your documents', body: 'Questions answered from your own files.' },
  { to: '/app/settings', icon: FileUp, title: 'Add documents', body: 'More documents, sharper results.' },
]

function Stat({ label, value, hint, loading }) {
  return (
    <div className="card p-6">
      <p className="t-label">{label}</p>
      {loading ? (
        <div className="skeleton mt-3 h-9 w-24" />
      ) : (
        <p className="tnum mt-2 font-display text-[34px] font-semibold leading-none tracking-[-0.04em] text-fg">{value}</p>
      )}
      {hint && <p className="mt-2 text-[13.5px] text-fg-3">{hint}</p>}
    </div>
  )
}

export default function Dashboard() {
  const id = useId()
  const { toast } = useToast()
  const [count, setCount] = useState(null)
  const [preferences, setPreferences] = useState(null)
  const [newPreferences, setNewPreferences] = useState('')
  const [offline, setOffline] = useState(false)
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(
    () =>
      Promise.allSettled([getRecordsCount(), getPreferences()]).then(([countRes, prefRes]) => {
        if (countRes.status === 'fulfilled') setCount(countRes.value.data)
        if (prefRes.status === 'fulfilled') setPreferences(prefRes.value.data?.preferences ?? null)
        setOffline(countRes.status === 'rejected' && prefRes.status === 'rejected')
        setLoading(false)
      }),
    [],
  )

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const retry = () => {
    setLoading(true)
    setOffline(false)
    fetchData()
  }

  // Saving is not wired to the backend yet; same behaviour as before, without the blocking alert.
  const handleSavePreferences = () => {
    toast({ tone: 'info', title: 'Saving preferences is coming soon', description: 'Your text stays here until then.' })
  }

  const hasDocuments = count > 0
  const hasPreferences = Boolean(preferences)
  const setupDone = hasDocuments && hasPreferences

  return (
    <AppPage title="Your career office" description="Everything Sumud knows about you, and where to go next.">
      {offline && (
        <div role="alert" className="card mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--r-sm)] bg-brand-red-soft text-brand-red">
            <WifiOff size={18} aria-hidden="true" />
          </span>
          <div className="flex-1">
            <p className="text-[15px] font-semibold text-fg">Can’t reach the Sumud server</p>
            <p className="text-[14px] text-fg-2">Scores, chat and uploads need it. Check that the backend is running, then try again.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={retry}>
            <RefreshCw aria-hidden="true" /> Try again
          </Button>
        </div>
      )}

      {!loading && !offline && !setupDone && (
        <section aria-labelledby={`${id}-setup`} className="card-sunken mb-6 p-6 md:p-7">
          <h2 id={`${id}-setup`} className="t-display t-h3">Get set up</h2>
          <p className="mt-1 text-[14.5px] text-fg-2">Two steps and Sumud can score any job against your real experience.</p>
          <ol className="mt-5 grid gap-3 md:grid-cols-2">
            {[
              { done: hasDocuments, title: 'Upload your CV', body: 'Plus any letters or project write-ups.', to: '/app/settings', cta: 'Upload' },
              { done: hasPreferences, title: 'Describe the job you want', body: 'Location, contract, field. Used in every score.', to: `#${id}-prefs`, cta: 'Write' },
            ].map(step => (
              <li key={step.title} className="flex items-center gap-4 rounded-[var(--r-md)] bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)]">
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${step.done ? 'bg-brand-green text-bg' : 'shadow-[inset_0_0_0_1.5px_var(--hairline-strong)]'}`}
                  aria-hidden="true"
                >
                  {step.done && <Check size={15} strokeWidth={3} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-[15px] font-semibold ${step.done ? 'text-fg-3 line-through' : 'text-fg'}`}>
                    {step.title}
                    <span className="sr-only">{step.done ? ' (done)' : ' (to do)'}</span>
                  </p>
                  <p className="text-[13.5px] text-fg-3">{step.body}</p>
                </div>
                {!step.done &&
                  (step.to.startsWith('#') ? (
                    <a href={step.to} className="btn btn-secondary btn-sm"><span>{step.cta}</span></a>
                  ) : (
                    <Button to={step.to} variant="secondary" size="sm">{step.cta}</Button>
                  ))}
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Pieces of your story indexed" value={count ?? '–'} hint="Small sections of your documents, ready to match against jobs." loading={loading} />
        <div className="card p-6">
          <p className="t-label">Job preferences</p>
          {loading ? (
            <div className="mt-3 space-y-2">
              <div className="skeleton h-4 w-full" />
              <div className="skeleton h-4 w-2/3" />
            </div>
          ) : (
            <p className={`mt-2 line-clamp-3 text-[15px] leading-relaxed ${hasPreferences ? 'text-fg' : 'text-fg-3'}`}>
              {hasPreferences ? preferences : 'Not set yet. Add them below so every score reflects what you want.'}
            </p>
          )}
        </div>
      </div>

      <h2 className="t-label mb-3 mt-10">Jump back in</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {actions.map(({ to, icon: Icon, title, body }) => (
          <li key={to}>
            <Link to={to} className="card group flex h-full flex-col p-6 no-underline transition-shadow hover:shadow-[inset_0_0_0_1px_var(--hairline-strong),var(--elev-md)]">
              <span className="grid h-10 w-10 place-items-center rounded-[var(--r-sm)] bg-sunken text-fg">
                <Icon size={18} aria-hidden="true" />
              </span>
              <span className="mt-5 flex items-center gap-1.5 text-[16px] font-semibold text-fg">
                {title}
                <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
              <span className="mt-1 text-[14px] leading-relaxed text-fg-2">{body}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section id={`${id}-prefs`} aria-labelledby={`${id}-prefs-title`} className="card mt-10 scroll-mt-24 p-6 md:p-7">
        <h2 id={`${id}-prefs-title`} className="t-display t-h3">Job preferences</h2>
        <p className="mt-1 text-[14.5px] text-fg-2">What you want from your next role. Sumud weighs this in every score.</p>
        <label htmlFor={`${id}-prefs-input`} className="sr-only">Job preferences</label>
        <textarea
          id={`${id}-prefs-input`}
          className="field mt-5 min-h-[120px] resize-y p-4 leading-relaxed"
          placeholder="Hybrid or remote, Berlin, full-time, frontend, open to relocation…"
          value={newPreferences}
          onChange={e => setNewPreferences(e.target.value)}
        />
        <div className="mt-4 flex justify-end">
          <Button onClick={handleSavePreferences} disabled={!newPreferences.trim()}>
            Save preferences
          </Button>
        </div>
      </section>
    </AppPage>
  )
}
