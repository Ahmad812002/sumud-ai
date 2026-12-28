import { useEffect, useRef, useState } from 'react'
import { Check, CircleAlert, Clock, FileText, Trash2, X } from 'lucide-react'
import { deleteDocument, ingestDocument, listDocuments } from '../services/api'
import { ApiError, describeError } from '../services/errors'
import { getSession } from '../services/session'
import AppPage, { Spinner } from '../components/app/AppPage'
import DropZone from '../components/app/DropZone'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import ErrorNotice from '../components/feedback/ErrorNotice'
import { useToast } from '../components/app/toast-context'
import { useLoad } from '../lib/useLoad'

const MAX_BYTES = 10 * 1024 * 1024 // same limit as documents_logic.py
const TYPES = { pdf: 'PDF', docx: 'Word', txt: 'Text', md: 'Markdown' }
const ACCEPT = Object.keys(TYPES).map(type => `.${type}`).join(',')

const CHECK_AGAIN_MS = 5000
const GIVE_UP_MS = 5 * 60_000 // no file takes this long to read: the server stopped halfway

const typeOf = name => TYPES[name.split('.').pop().toLowerCase()]

function dayAdded(iso) {
  const day = new Date(iso)
  if (day.toDateString() === new Date().toDateString()) return 'today'
  return day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Catches what the server would refuse anyway, before uploading megabytes to find out. */
function checkFile(file) {
  if (!typeOf(file.name)) {
    return new ApiError({ code: 'UNSUPPORTED_FILE_TYPE', message: 'Sumud can’t read this kind of file. Use PDF, Word (.docx), text or Markdown.' })
  }
  if (file.size === 0) return new ApiError({ code: 'EMPTY_FILE', message: 'This file is empty. Check that it saved properly and add it again.' })
  if (file.size > MAX_BYTES) {
    const size = Math.ceil((file.size / 1024 / 1024) * 10) / 10
    return new ApiError({ code: 'FILE_TOO_LARGE', message: `This file is ${size} MB. The limit is 10 MB.` })
  }
  return null
}

/**
 * The server keeps a row for a file it is reading or failed to read. While that
 * same file is shown as an upload, which knows more, its row stays out of the list.
 */
const isSameFile = (upload, doc) =>
  upload.file.name === doc.name &&
  ((doc.status === 'failed' && upload.state !== 'refused') ||
    (doc.status === 'processing' && upload.state === 'reading'))

const TONES = {
  plain: 'bg-sunken text-fg-2',
  good: 'bg-brand-green-soft text-brand-green',
  bad: 'bg-brand-red-soft text-brand-red',
}

function Row({ name, icon, tone = 'plain', action, children }) {
  return (
    <li className="flex items-start gap-3 py-3.5">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[var(--r-sm)] ${TONES[tone]}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium leading-snug text-fg" title={name}>{name}</p>
        <div className="mt-0.5 break-words text-[13.5px] leading-snug text-fg-2">{children}</div>
      </div>
      {action}
    </li>
  )
}

function UploadRow({ upload, onRetry, onDismiss }) {
  const { file, state, error } = upload
  if (!error) {
    return (
      <Row name={file.name} icon={state === 'reading' ? <Spinner size={18} /> : <Clock size={18} aria-hidden="true" />}>
        {state === 'reading' ? 'Uploading and reading…' : 'Waiting for the file before it'}
      </Row>
    )
  }
  const { description, retryable } = describeError(error)
  return (
    <Row
      name={file.name}
      tone="bad"
      icon={<CircleAlert size={18} aria-hidden="true" />}
      action={
        <button type="button" className="icon-btn" onClick={onDismiss} aria-label={`Dismiss ${file.name}`}>
          <X size={17} aria-hidden="true" />
        </button>
      }
    >
      <p role="alert">{description}</p>
      {retryable && <Button size="sm" variant="secondary" className="mb-1 mt-2.5" onClick={onRetry}>Try again</Button>}
    </Row>
  )
}

function DocumentRow({ doc, isNew = false, onDelete }) {
  const failed = doc.status === 'failed'
  const reading = doc.status === 'processing'
  const Icon = failed ? CircleAlert : reading ? Clock : isNew ? Check : FileText
  return (
    <Row
      name={doc.name}
      tone={failed ? 'bad' : isNew ? 'good' : 'plain'}
      icon={<Icon size={18} aria-hidden="true" />}
      action={
        <button type="button" className="icon-btn" onClick={onDelete} aria-label={`Delete ${doc.name}`}>
          <Trash2 size={17} aria-hidden="true" />
        </button>
      }
    >
      {failed ? (
        <><span className="font-semibold text-brand-red">Couldn’t be read.</span> Delete it and add it again. If it’s a scan, use a version with text you can select.</>
      ) : reading ? (
        <><span className="font-semibold text-fg">Still reading.</span> If it stays like this, delete it and add it again.</>
      ) : (
        <>{[typeOf(doc.name), 'added'].filter(Boolean).join(', ')} <time dateTime={doc.addedAt}>{dayAdded(doc.addedAt)}</time></>
      )}
    </Row>
  )
}

const IDEAS = [
  ['Your CV', 'Start here. It’s enough on its own to score a job and write a first letter.'],
  ['Old cover letters', 'They often hold details you left off your CV.'],
  ['Project write-ups', 'What you built, why, and how it went. The best letters draw on these.'],
]

function WhatToAdd() {
  return (
    <dl className="mt-2 divide-y divide-[var(--hairline)]">
      {IDEAS.map(([title, body]) => (
        <div key={title} className="py-4">
          <dt className="text-[15.5px] font-semibold text-fg">{title}</dt>
          <dd className="mt-1 text-[15px] leading-relaxed text-fg-2">{body}</dd>
        </div>
      ))}
    </dl>
  )
}

const DELETE_NOTES = {
  ready: 'Sumud will stop using it for scores, letters and answers. Scores and letters you already have stay as they are.',
  processing: 'Sumud hasn’t finished reading it. You can add the file again afterwards.',
  failed: 'Sumud couldn’t read it, so no score or letter uses it.',
}

export default function Documents() {
  const { toast } = useToast()
  const { data, error, loading, reload } = useLoad(listDocuments)
  const headingRef = useRef(null)
  const queue = useRef(Promise.resolve())
  // Newest first, like the list. A finished upload keeps its place and becomes a document.
  const [uploads, setUploads] = useState([]) // { id, file, state: waiting | reading | added | failed | refused, error, document }
  const [deleted, setDeleted] = useState([])
  const [removing, setRemoving] = useState(null)
  const [removeBusy, setRemoveBusy] = useState(false)
  const [rowsGone, setRowsGone] = useState(0)

  // The button that was pressed goes away with its row, so keyboard focus needs somewhere to go.
  useEffect(() => {
    if (rowsGone) headingRef.current?.focus()
  }, [rowsGone])

  // Someone who left during an upload comes back to a file that is still being read.
  useEffect(() => {
    const reading = data?.some(doc => doc.status === 'processing' && Date.now() - new Date(doc.addedAt) < GIVE_UP_MS)
    if (!reading) return
    const timer = setTimeout(reload, CHECK_AGAIN_MS)
    return () => clearTimeout(timer)
  }, [data, reload])

  const patch = (id, changes) => setUploads(all => all.map(u => (u.id === id ? { ...u, ...changes } : u)))

  const run = ({ id, file }) => {
    const owner = getSession()?.user_id
    // One after another: each file is read and indexed by an outside service with a rate limit.
    queue.current = queue.current.then(async () => {
      if (getSession()?.user_id !== owner) return // never add the rest to someone else's account
      patch(id, { state: 'reading' })
      try {
        patch(id, { state: 'added', document: await ingestDocument(file) })
        reload() // the server drops the row an earlier failed attempt left behind
      } catch (err) {
        patch(id, { state: 'failed', error: err })
        // Added in another tab, or by an upload whose answer never arrived: show it.
        if (err.code === 'DUPLICATE_DOCUMENT') reload()
      }
    })
  }

  const addFiles = files => {
    const added = files.map(file => {
      const wrong = checkFile(file)
      return { id: crypto.randomUUID(), file, state: wrong ? 'refused' : 'waiting', error: wrong, document: null }
    })
    setUploads(all => [...added].reverse().concat(all))
    added.filter(u => !u.error).forEach(run)
  }

  const retry = upload => {
    patch(upload.id, { state: 'waiting', error: null })
    run(upload)
  }

  const dismiss = async ({ id, file, state }) => {
    setUploads(all => all.filter(u => u.id !== id))
    setRowsGone(n => n + 1)
    if (state === 'refused') return // never reached the server
    // The server kept a row for the failed attempt. Without this it would show up after the next upload.
    try {
      const rows = await listDocuments()
      const left = rows.filter(doc => doc.status === 'failed' && doc.name === file.name).map(doc => doc.id)
      setDeleted(all => [...all, ...left])
      await Promise.all(left.map(deleteDocument))
    } catch {
      // Not worth an error message: at worst the row is listed later and can be deleted there.
    }
  }

  const remove = async () => {
    const { id, name } = removing
    setRemoveBusy(true)
    try {
      await deleteDocument(id).catch(err => {
        if (err.code !== 'DOCUMENT_NOT_FOUND') throw err // already gone is what was asked for
      })
      setDeleted(all => [...all, id])
      setUploads(all => all.filter(u => u.document?.id !== id))
      toast({ tone: 'success', title: `${name} deleted` })
      setRowsGone(n => n + 1)
    } catch (err) {
      toast({ tone: 'error', title: `Couldn’t delete ${name}`, description: describeError(err).description })
    } finally {
      setRemoveBusy(false)
      setRemoving(null)
    }
  }

  const stored = (data ?? []).filter(doc =>
    !deleted.includes(doc.id) && !uploads.some(u => u.document?.id === doc.id || isSameFile(u, doc)))
  const left = uploads.filter(u => u.state === 'waiting' || u.state === 'reading').length
  const count = stored.filter(doc => doc.status === 'ready').length + uploads.filter(u => u.document).length
  const empty = Boolean(data) && !stored.length && !uploads.length

  return (
    <AppPage title="Documents" description="Scores, letters and answers are built only from what you add here.">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
        <section aria-labelledby="add-title" className="card p-5 md:p-6 lg:sticky lg:top-8">
          <h2 id="add-title" className="t-display t-h3">Add documents</h2>
          <DropZone
            onFiles={addFiles}
            accept={ACCEPT}
            multiple
            label={empty ? 'Add your CV' : 'Add files'}
            hint="PDF, Word, text or Markdown, up to 10 MB each"
            className="mt-4 min-h-[200px] lg:min-h-[300px]"
          />
          {!empty && (
            <p className="mt-4 text-[14.5px] leading-relaxed text-fg-2">
              Old cover letters and project write-ups help too. Details that didn’t fit on your CV often make the best letters.
            </p>
          )}
        </section>

        <section aria-labelledby="docs-title" aria-busy={loading} className="card p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="docs-title" ref={headingRef} tabIndex={-1} className="t-display t-h3 outline-none">{empty ? 'What to add' : 'Your documents'}</h2>
            <p role="status" className="tnum text-[13.5px] text-fg-3">
              {left ? `${left} left to read` : count ? `${count} ${count === 1 ? 'document' : 'documents'}` : ''}
            </p>
          </div>

          {error && <ErrorNotice error={error} title="Couldn’t load your documents" onRetry={reload} busy={loading} className="mt-4" />}
          {empty && <WhatToAdd />}
          {(uploads.length > 0 || stored.length > 0) && (
            <ul className="mt-2 divide-y divide-[var(--hairline)]">
              {uploads.map(upload => (upload.document
                ? <DocumentRow key={upload.id} doc={upload.document} isNew onDelete={() => setRemoving(upload.document)} />
                : <UploadRow key={upload.id} upload={upload} onRetry={() => retry(upload)} onDismiss={() => dismiss(upload)} />
              ))}
              {stored.map(doc => <DocumentRow key={doc.id} doc={doc} onDelete={() => setRemoving(doc)} />)}
            </ul>
          )}
          {!data && loading && (
            <div className="mt-4 space-y-3" aria-hidden="true">
              {[0, 1, 2].map(i => <div key={i} className="skeleton h-12 w-full" />)}
            </div>
          )}
        </section>
      </div>

      {removing && (
        <ConfirmDialog
          title="Delete this document?"
          body={<><span className="break-words font-semibold text-fg">{removing.name}</span><span className="mt-1.5 block">{DELETE_NOTES[removing.status]}</span></>}
          action="Delete document"
          busy={removeBusy}
          onConfirm={remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </AppPage>
  )
}
