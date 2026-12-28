import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/**
 * The step after an email was requested: "Check your inbox" in place of the form.
 * The address and the time are kept in the history state, so they survive a reload and
 * never appear in the URL. Going back to the form puts focus in the email field.
 */
export function useInboxStep(emailRef) {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const go = next => navigate(pathname + search, { replace: true, state: next })
  const editing = Boolean(state?.editing)

  useEffect(() => {
    if (editing) emailRef.current?.focus()
  }, [editing, emailRef])

  return {
    sentTo: state?.sentTo ?? null,
    sentAt: state?.sentAt,
    /** Also call it after sending again, to restart the wait. */
    openInbox: email => go({ sentTo: email.trim(), sentAt: Date.now() }),
    changeEmail: () => go({ email: state.sentTo, editing: true }),
  }
}
