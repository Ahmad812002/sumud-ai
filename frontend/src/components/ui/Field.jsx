import { useId } from 'react'

/** Label, control, then one line below it that is either the hint or the error. */
export default function Field({ label, hint, error, aside, className = '', children }) {
  const id = useId()
  const noteId = `${id}-note`
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14.5px] font-semibold text-fg">{label}</label>
        {aside}
      </div>
      <div className="mt-2">
        {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? noteId : undefined })}
      </div>
      {(error || hint) && (
        <p id={noteId} role={error ? 'alert' : undefined} className={`mt-2 text-[13.5px] leading-snug ${error ? 'text-brand-red' : 'text-fg-3'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}
