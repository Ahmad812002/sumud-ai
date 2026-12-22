import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function PasswordInput({ inputRef, ...props }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <input ref={inputRef} type={shown ? 'text' : 'password'} className="field h-12 pl-4 pr-12" {...props} />
      <button
        type="button"
        onClick={() => setShown(s => !s)}
        aria-label={shown ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0.5 right-0.5 grid w-11 place-items-center rounded-[var(--r-sm)] text-fg-3 hover:text-fg"
      >
        {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  )
}
