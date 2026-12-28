import { Check } from 'lucide-react'
import { PASSWORD_RULES } from './authForm'

/**
 * The rules for a new password, ticked off while typing.
 * Give `id` to the input's aria-describedby: screen readers then read the list with the
 * field. Only the moment everything is met is announced, not every key press.
 */
export default function PasswordRules({ id, password }) {
  const met = PASSWORD_RULES.map(rule => rule.test(password))
  return (
    <>
      <ul id={id} className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 text-[13.5px] leading-snug sm:grid-cols-2">
        {PASSWORD_RULES.map(({ needs }, i) => (
          <li key={needs} className={`flex items-center gap-2 transition-colors sm:first:col-span-2 ${met[i] ? 'text-fg' : 'text-fg-3'}`}>
            <span
              className={`grid h-4 w-4 shrink-0 place-items-center rounded-full transition-colors ${met[i] ? 'bg-brand-green-soft text-brand-green' : 'shadow-[inset_0_0_0_1px_var(--hairline-strong)]'}`}
              aria-hidden="true"
            >
              {met[i] && <Check size={11} strokeWidth={3.5} />}
            </span>
            <span className="first-letter:uppercase">{needs}</span>
            {password && <span className="sr-only">{met[i] ? ', done.' : ', still missing.'}</span>}
            {i === 0 && password && !met[i] && <span className="tnum ml-auto" aria-hidden="true">{[...password].length} so far</span>}
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">{met.every(Boolean) && 'Your password meets every rule.'}</p>
    </>
  )
}
