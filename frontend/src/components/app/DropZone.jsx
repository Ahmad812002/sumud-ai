import { useRef, useState } from 'react'
import { FileUp } from 'lucide-react'

/** A drop zone that is also a real button, so keyboard and screen reader users can upload too. */
export default function DropZone({ onFiles, accept, label, hint, multiple = false, disabled = false, className = '' }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={e => !e.currentTarget.contains(e.relatedTarget) && setDragging(false)}
        onDrop={e => {
          e.preventDefault()
          setDragging(false)
          const files = [...e.dataTransfer.files]
          if (files.length) onFiles(multiple ? files : files.slice(0, 1))
        }}
        className={`flex w-full flex-col items-center justify-center rounded-[var(--r-md)] border-[1.5px] border-dashed px-6 py-9 text-center transition-colors disabled:opacity-60 ${
          dragging ? 'border-accent bg-accent-soft' : 'border-[var(--hairline-strong)] hover:border-fg-3 hover:bg-sunken'
        } ${className}`}
      >
        <FileUp size={22} className="text-fg-2" aria-hidden="true" />
        <span className="mt-3 text-[15px] font-semibold text-fg">{dragging ? 'Let go to add' : label}</span>
        <span className="mt-1 text-[13.5px] text-fg-3">{hint}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={e => {
          const files = [...e.target.files]
          if (files.length) onFiles(files)
          e.target.value = '' // allows choosing the same file again
        }}
      />
    </>
  )
}
