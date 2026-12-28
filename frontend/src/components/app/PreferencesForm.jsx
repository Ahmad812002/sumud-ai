import { useState } from 'react'
import { getPreferences, savePreferences } from '../../services/api'
import { useLoad } from '../../lib/useLoad'
import Button from '../ui/Button'
import Field from '../ui/Field'
import ErrorNotice from '../feedback/ErrorNotice'
import { Spinner } from './AppPage'
import { useToast } from './toast-context'

const IDEAS = ['Remote or hybrid', 'Full-time', 'Small team', 'No agencies', 'Visa support needed']

function Form({ saved, onSaved }) {
  const { toast } = useToast()
  const [text, setText] = useState(saved)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const changed = text.trim() !== saved.trim()

  const submit = async e => {
    e?.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await savePreferences(text.trim())
      onSaved(text.trim())
      toast(text.trim()
        ? { tone: 'success', title: 'Preferences saved', description: 'They count in every score from now on.' }
        : { tone: 'success', title: 'Preferences cleared' })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  const addIdea = idea => setText(t => (t.trim() ? `${t.trim().replace(/[.,]$/, '')}, ${idea.toLowerCase()}` : idea))

  return (
    <form onSubmit={submit}>
      <Field label="What you’re looking for" hint="Place, hours, field, salary, anything that would make you say no.">
        {field => (
          <textarea
            {...field}
            className="field min-h-[132px] resize-y p-4 leading-relaxed"
            placeholder="Berlin or remote, full-time, product teams…"
            value={text}
            onChange={e => setText(e.target.value)}
          />
        )}
      </Field>
      <div className="mt-3 flex flex-wrap gap-2">
        {IDEAS.filter(idea => !text.toLowerCase().includes(idea.toLowerCase())).map(idea => (
          <button key={idea} type="button" className="pill" onClick={() => addIdea(idea)}>{idea}</button>
        ))}
      </div>
      {error && <ErrorNotice error={error} title="Couldn’t save your preferences" onRetry={submit} busy={busy} className="mt-5" />}
      <Button type="submit" className="mt-5" disabled={busy || !changed} aria-busy={busy}>
        {busy ? <><Spinner /> Saving…</> : 'Save preferences'}
      </Button>
    </form>
  )
}

export default function PreferencesForm() {
  const { data, error, loading, reload, setData } = useLoad(getPreferences)
  if (error) return <ErrorNotice error={error} title="Couldn’t load your preferences" onRetry={reload} busy={loading} />
  if (data === undefined) return <div className="skeleton h-[230px] w-full" />
  return <Form saved={data} onSaved={setData} />
}
