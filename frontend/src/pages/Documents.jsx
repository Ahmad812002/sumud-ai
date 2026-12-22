import { useEffect, useRef, useState } from 'react'
import { Check, CircleAlert, FileText, RefreshCw, Trash2, X } from 'lucide-react'
import { deleteDocument, ingestDocument, listDocuments, loadCV, uploadCV } from '../services/api'
import { ApiError, describeError } from '../services/errors'
import AppPage, { Spinner } from '../components/app/AppPage'
import DropZone from '../components/app/DropZone'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import ErrorNotice from '../components/feedback/ErrorNotice'
import { useToast } from '../components/app/toast-context'
import { useLoad } from '../lib/useLoad'

const MAX_BYTES = 10 * 1024 * 1024 // same limit as documents_logic.py
const TYPES = ['pdf', 'docx', 'txt', 'md']

/** Catches what the server would refuse anyway, before uploading megabytes to find out. */
function checkFile(file, types) {
  const type = file.name.split('.').pop().toLowerCase()
  if (!types.includes(type)) {
    const message = types.length === 1
      ? 'Your CV needs to be a PDF. You can export one from Word or Google Docs.'
      : 'Sumud can’t read this kind of file. Use PDF, Word (.docx), text or Markdown.'
    return new ApiError({ code: 'UNSUPPORTED_FILE_TYPE', message })
  }
  if (file.size === 0) return new ApiError({ code: 'EMPTY_FILE', message: 'This file is empty. Check that it saved properly and add it again.' })
  if (file.size > MAX_BYTES) {
    const size = Math.round(file.size / 1024 / 1024)
    return new ApiError({ code: 'FILE_TOO_LARGE', message: `This file is ${size} MB. The limit is 10 MB.` })
  }
  return null
}

function Uploads({ uploads, onRetry, onDismiss }) {
  if (!uploads.length) return null
  return (
    <ul className="mt-4 space-y-2" aria-label="Uploads">
      {uploads.map(upload => {
        const problem = upload.error && describeError(upload.error)
        return (
          <li key={upload.id} className={`flex items-start gap-3 rounded-[var(--r-md)] p-3.5 ${problem ? 'bg-brand-red-soft' : 'bg-sunken'}`}>
            <span className={`mt-0.5 ${problem ? 'text-brand-red' : upload.done ? 'text-brand-green' : 'text-fg-2'}`}>
              {problem ? <CircleAlert size={18} aria-hidden="true" /> : upload.done ? <Check size={18} strokeWidth={2.5} aria-hidden="true" /> : <Spinner size={18} />}
            </span>
            <div className="min-w-0 flex-1" role={problem ? 'alert' : 'status'}>
              <p className="truncate text-[14.5px] font-semibold text-fg">{upload.file.name}</p>
              <p className="mt-0.5 text-[13.5px] leading-snug text-fg-2">
                {problem ? problem.description : upload.done ? 'Added' : upload.waiting ? 'Waiting' : 'Uploading and reading…'}
              </p>
            </div>
            {problem?.retryable && <Button size="sm" variant="secondary" onClick={() => onRetry(upload)}>Try again</Button>}
            {problem && (
              <button type="button" className="icon-btn -m-1.5" onClick={() => onDismiss(upload.id)} aria-label={`Dismiss ${upload.file.name}`}>
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export default function Documents() {
  const { toast } = useToast()
  const documents = useLoad(listDocuments)
  const cv = useLoad(loadCV)
  const cvInput = useRef(null)
  const queue = useRef(Promise.resolve())
  const [uploads, setUploads] = useState([])
  const [cvBusy, setCvBusy] = useState(false)
  const [cvError, setCvError] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [removeBusy, setRemoveBusy] = useState(false)

  const cvUrl = cv.data
  useEffect(() => () => { if (cvUrl) URL.revokeObjectURL(cvUrl) }, [cvUrl])

  const patch = (id, changes) => setUploads(all => all.map(u => (u.id === id ? { ...u, ...changes } : u)))

  const run = ({ id, file }) => {
    // One after another: each file is read and indexed by an outside service with a rate limit.
    queue.current = queue.current.then(async () => {
      patch(id, { waiting: false })
      try {
        await ingestDocument(file)
        patch(id, { done: true })
        await documents.reload()
        setTimeout(() => setUploads(all => all.filter(u => u.id !== id)), 2500)
      } catch (error) {
        patch(id, { error })
      }
    })
  }

  const addFiles = files => {
    const added = files.map(file => ({ id: crypto.randomUUID(), file, waiting: true, error: checkFile(file, TYPES) }))
    setUploads(all => [...all, ...added])
    added.filter(u => !u.error).forEach(run)
  }

  const addCV = async file => {
    const wrong = checkFile(file, ['pdf'])
    if (wrong) return setCvError(wrong)
    setCvBusy(true)
    setCvError(null)
    try {
      await uploadCV(file)
      toast({ tone: 'success', title: cvUrl ? 'CV replaced' : 'CV added', description: 'Scores, letters and answers use it from now on.' })
      await Promise.all([cv.reload(), documents.reload()])
    } catch (error) {
      setCvError(error)
    } finally {
      setCvBusy(false)
    }
  }

  const remove = async () => {
    setRemoveBusy(true)
    try {
      await deleteDocument(removing.id)
      documents.setData(documents.data.filter(d => d.id !== removing.id))
      if (removing.type === 'cv') cv.setData(null)
      toast({ tone: 'success', title: `${removing.name} deleted` })
    } catch (error) {
      toast({ tone: 'error', title: `Couldn’t delete ${removing.name}`, description: describeError(error).description })
    } finally {
      setRemoveBusy(false)
      setRemoving(null)
    }
  }

  const cvEntry = documents.data?.find(d => d.type === 'cv')
  const list = documents.data?.filter(d => d !== cvEntry)

  return (
    <AppPage title="Documents" description="Scores, letters and answers are built only from what you add here.">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <section aria-labelledby="cv-title" className="card p-5 md:p-6">
          <div className="flex min-h-10 items-center justify-between gap-3">
            <h2 id="cv-title" className="t-display t-h3">Your CV</h2>
            {cvUrl && (
              <div className="flex items-center gap-1">
                <Button variant="secondary" size="sm" onClick={() => cvInput.current?.click()} disabled={cvBusy} aria-busy={cvBusy}>
                  {cvBusy ? <Spinner /> : <RefreshCw aria-hidden="true" />} {cvBusy ? 'Replacing…' : 'Replace'}
                </Button>
                {cvEntry && (
                  <button type="button" className="icon-btn" onClick={() => setRemoving(cvEntry)} disabled={cvBusy} aria-label="Delete your CV">
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
          {cvError && <ErrorNotice error={cvError} title="Couldn’t add your CV" className="mt-4" />}

          <div className="mt-4">
            {cv.loading && !cvUrl ? (
              <div className="skeleton h-[420px] w-full" />
            ) : cv.error && !cvUrl ? (
              <ErrorNotice error={cv.error} title="Couldn’t load your CV" onRetry={cv.reload} busy={cv.loading} />
            ) : cvUrl ? (
              <>
                <iframe
                  src={`${cvUrl}#toolbar=0&navpanes=0&view=FitH`}
                  title="Preview of your CV"
                  className="h-[min(64vh,620px)] w-full rounded-[var(--r-md)] bg-sunken shadow-[0_0_0_1px_var(--hairline)] max-md:hidden"
                />
                {/* Phones don't show PDFs inside a page. */}
                <Button variant="secondary" href={cvUrl} target="_blank" rel="noreferrer" className="w-full md:!hidden">
                  <FileText aria-hidden="true" /> Open your CV
                </Button>
              </>
            ) : (
              <DropZone
                onFiles={([file]) => addCV(file)}
                accept=".pdf"
                disabled={cvBusy}
                label={cvBusy ? 'Reading your CV…' : 'Add your CV'}
                hint="PDF, up to 10 MB"
                className="min-h-[300px]"
              />
            )}
          </div>
          <input
            ref={cvInput}
            type="file"
            accept=".pdf"
            hidden
            onChange={e => {
              if (e.target.files[0]) addCV(e.target.files[0])
              e.target.value = ''
            }}
          />
        </section>

        <section aria-labelledby="docs-title" className="card p-5 md:p-6">
          <h2 id="docs-title" className="t-display t-h3 flex min-h-10 items-center">Everything else</h2>
          <p className="mb-4 max-w-[52ch] text-[15px] leading-relaxed text-fg-2">
            Old cover letters, project write-ups, references. Details that didn’t fit on your CV often make the best letters.
          </p>
          <DropZone onFiles={addFiles} accept={TYPES.map(t => `.${t}`).join(',')} multiple label="Add files" hint="PDF, Word, text or Markdown, up to 10 MB each" />
          <Uploads
            uploads={uploads}
            onRetry={upload => { patch(upload.id, { error: null, waiting: true }); run(upload) }}
            onDismiss={id => setUploads(all => all.filter(u => u.id !== id))}
          />

          <div className="mt-6" aria-busy={documents.loading}>
            {!list && documents.loading && [0, 1, 2].map(i => <div key={i} className="skeleton mt-2 h-14 w-full" />)}
            {documents.error && <ErrorNotice error={documents.error} title="Couldn’t load your documents" onRetry={documents.reload} busy={documents.loading} />}
            {list?.length === 0 && <p className="py-4 text-[15px] text-fg-2">Nothing here yet. Your CV alone is enough to start.</p>}
            {list?.length > 0 && (
              <ul className="divide-y divide-[var(--hairline)] border-t border-hairline">
                {list.map(doc => (
                  <li key={doc.id} className="flex items-center gap-3 py-3">
                    <FileText size={18} className="shrink-0 text-fg-3" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-fg" title={doc.name}>{doc.name}</span>
                    <button type="button" className="icon-btn" onClick={() => setRemoving(doc)} aria-label={`Delete ${doc.name}`}>
                      <Trash2 size={17} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {removing && (
        <ConfirmDialog
          title={`Delete ${removing.name}?`}
          body="Sumud will stop using it for scores, letters and answers. Letters you’ve already written stay as they are."
          action="Delete document"
          busy={removeBusy}
          onConfirm={remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </AppPage>
  )
}
