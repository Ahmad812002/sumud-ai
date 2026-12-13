import { useEffect, useId, useRef, useState } from 'react'
import { FileText, FileUp, RefreshCw, Upload } from 'lucide-react'
import { ingestDocument, getRecordsCount, getCV, upload_CV } from '../services/api'
import AppPage, { Spinner } from '../components/app/AppPage'
import Button from '../components/ui/Button'
import { useToast } from '../components/app/toast-context'

const ACCEPT = '.pdf,.txt,.docx,.md'

/** A drop zone that is also a real button, so keyboard and screen-reader users can upload too. */
function DropZone({ onFile, busy, label, hint, accept, icon: Icon = FileUp, className = '' }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault()
          setDragging(false)
          const file = e.dataTransfer.files[0]
          if (file) onFile(file)
        }}
        className={`flex w-full flex-col items-center justify-center rounded-[var(--r-md)] border-[1.5px] border-dashed px-6 py-10 text-center transition-colors disabled:cursor-wait ${
          dragging ? 'border-fg bg-sunken' : 'border-[var(--hairline-strong)] hover:border-fg-3 hover:bg-sunken'
        } ${className}`}
      >
        <span className="grid h-11 w-11 place-items-center rounded-full bg-sunken text-fg">
          {busy ? <Spinner size={18} /> : <Icon size={18} aria-hidden="true" />}
        </span>
        <span className="mt-4 text-[15px] font-semibold text-fg">{busy ? 'Uploading…' : label}</span>
        <span className="mt-1 text-[13.5px] text-fg-3">{hint}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={e => {
          const file = e.target.files[0]
          if (file) onFile(file)
          e.target.value = '' // allow choosing the same file again
        }}
      />
    </>
  )
}

export default function Settings() {
  const id = useId()
  const { toast } = useToast()
  const [count, setCount] = useState(null)
  const [loading, setLoading] = useState(false)
  const [cvLoading, setCvLoading] = useState(false)
  const [cvUrl, setCvUrl] = useState(null)
  const [lastResult, setLastResult] = useState('')
  const cvInputRef = useRef(null)

  const refreshCount = () =>
    getRecordsCount()
      .then(res => setCount(res.data))
      .catch(err => {
        console.error(err)
        setCount(current => current ?? '–') // stop the skeleton; show an empty value instead
      })

  useEffect(() => {
    getCV()
      .then(res => setCvUrl(`${import.meta.env.VITE_BASE_URL}${res.data.cv_url}`))
      .catch(() => setCvUrl(null)) // no CV yet: show the upload zone
    refreshCount()
  }, [])

  const ingestFile = async file => {
    setLoading(true)
    try {
      const res = await ingestDocument(file)
      if (res.data?.message?.includes('ingested successfully')) {
        toast({ tone: 'success', title: `${file.name} added`, description: 'It will be used in every score, letter and answer.' })
        setLastResult(`${file.name} added.`)
        refreshCount()
      }
    } catch (err) {
      const status = err.response?.status
      const detail = err.response?.data?.detail
      if (status === 409 || status === 401 || status === 403) {
        toast({ tone: 'info', title: detail || `${file.name} was not added` })
        setLastResult(detail || `${file.name} was not added.`)
      } else {
        const description = err.response ? detail : 'Can’t reach the Sumud server. Check that the backend is running.'
        toast({ tone: 'error', title: `Couldn’t add ${file.name}`, description })
        setLastResult(`Couldn’t add ${file.name}.`)
      }
    } finally {
      setLoading(false)
    }
  }

  const uploadCV = async file => {
    setCvLoading(true)
    try {
      const uploadRes = await upload_CV(file)
      if (uploadRes.data.message == `A CV with the name ${file.name} is already uploaded.`) {
        toast({ tone: 'info', title: `A CV named ${file.name} is already uploaded` })
        return
      }

      const ingestRes = await ingestDocument(file)
      if (ingestRes.data.message.includes('is already ingested.')) {
        toast({ tone: 'info', title: `${file.name} is already in your documents` })
        return
      }

      setCvUrl(`${import.meta.env.VITE_BASE_URL}${uploadRes.data.cv_url}`)
      toast({ tone: 'success', title: 'CV uploaded', description: 'Sumud now has your CV to work from.' })
      refreshCount()
    } catch (err) {
      console.error(err)
      toast({
        tone: 'error',
        title: 'CV upload failed',
        description: err.response?.data?.detail ?? (err.response ? 'Try again in a moment.' : 'Can’t reach the Sumud server.'),
      })
    } finally {
      setCvLoading(false)
    }
  }

  return (
    <AppPage title="Documents" description="Everything Sumud knows about you comes from what you upload here.">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          {/* Knowledge base */}
          <section aria-labelledby={`${id}-kb`} className="card p-6">
            <h2 id={`${id}-kb`} className="t-label">Your knowledge base</h2>
            <div className="mt-2 flex items-baseline gap-2">
              {count === null ? (
                <span className="skeleton inline-block h-9 w-16" />
              ) : (
                <span className="tnum font-display text-[40px] font-semibold leading-none tracking-[-0.04em] text-fg">{count}</span>
              )}
              <span className="text-[14.5px] text-fg-2">pieces indexed</span>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-fg-3">
              Each document is split into small, searchable pieces. Sumud picks the most relevant ones for every job.
            </p>
          </section>

          {/* Add document */}
          <section aria-labelledby={`${id}-add`} className="card p-6">
            <h2 id={`${id}-add`} className="text-[16px] font-semibold text-fg">Add a document</h2>
            <p className="mb-4 mt-1 text-[14px] text-fg-2">Cover letters, project write-ups, certificates, anything that tells your story.</p>
            <DropZone
              onFile={ingestFile}
              busy={loading}
              accept={ACCEPT}
              label="Drop a file, or choose one"
              hint="PDF, Word, text or Markdown"
            />
            <p role="status" className="sr-only">{lastResult}</p>
          </section>
        </div>

        {/* CV */}
        <section aria-labelledby={`${id}-cv`} className="card flex flex-col p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id={`${id}-cv`} className="text-[16px] font-semibold text-fg">Your CV</h2>
            {cvUrl && (
              <Button variant="secondary" size="sm" onClick={() => cvInputRef.current?.click()} disabled={cvLoading}>
                {cvLoading ? <Spinner /> : <RefreshCw aria-hidden="true" />} Replace
              </Button>
            )}
          </div>

          {cvUrl ? (
            <iframe
              src={cvUrl}
              className="mt-4 h-[460px] w-full flex-1 rounded-[var(--r-md)] bg-sunken shadow-[inset_0_0_0_1px_var(--hairline)]"
              title="Preview of your CV"
            />
          ) : (
            <div className="mt-4 flex-1">
              <DropZone
                onFile={uploadCV}
                busy={cvLoading}
                accept=".pdf"
                icon={FileText}
                label="Upload your CV"
                hint="PDF only. Shown here as a preview."
                className="h-full min-h-[300px]"
              />
            </div>
          )}
          <input
            ref={cvInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={e => {
              const file = e.target.files[0]
              if (file) uploadCV(file)
              e.target.value = ''
            }}
          />
          <p className="mt-4 flex items-center gap-2 text-[13px] text-fg-3">
            <Upload size={14} aria-hidden="true" /> Uploading a new CV replaces the previous one.
          </p>
        </section>
      </div>
    </AppPage>
  )
}
