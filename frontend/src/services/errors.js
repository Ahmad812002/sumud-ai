/**
 * One error type for the whole app.
 *
 * The backend answers every failure with { detail, code, fields?, ref? } (error_handlers.py).
 * toApiError() turns that, and everything that can go wrong before a response
 * exists, into an ApiError. describeError() turns an ApiError into words.
 *
 * Copy rules: say what happened, then what to do next. Never blame the person,
 * never show a status code, and say so when their work is safe.
 */
export class ApiError extends Error {
  constructor({ code, message, status = 0, fields = {}, ref = null, cause }) {
    super(message, { cause })
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.fields = fields
    this.ref = ref
  }
}

const COPY = {
  OFFLINE: 'You’re offline. Reconnect and try again. Nothing you typed is lost.',
  UNREACHABLE: 'Sumud’s server isn’t answering. It may be restarting, so try again in a moment.',
  CLIENT_TIMEOUT: 'This is taking longer than it should. Try again.',
  AI_BUSY: 'The AI service is handling too many requests right now. Wait a few seconds and try again.',
  AI_TIMEOUT: 'The AI took too long to answer. Trying again usually works.',
  AI_UNAVAILABLE: 'The AI service isn’t available right now. Try again in a few minutes.',
  AI_BAD_RESPONSE: 'The AI’s answer came back incomplete. Try again.',
  STORAGE_UNAVAILABLE: 'Sumud can’t reach your saved data right now. It’s safe. Try again in a moment.',
  SERVICE_UNAVAILABLE: 'A service Sumud depends on isn’t answering. Try again in a few minutes.',
  SERVER_MISCONFIGURED: 'Sumud isn’t set up correctly on the server. This one is ours to fix, not yours.',
  INTERNAL_ERROR: 'Something broke on our side. Try again, and tell us if it keeps happening.',
  SESSION_EXPIRED: 'Your session has ended. Sign in again to carry on.',
  DUPLICATE_DOCUMENT: 'You’ve already added this file, maybe under another name.',
  TOO_MANY_REQUESTS: 'Too many attempts. Wait a minute, then try again.',
}

/** Trying the same thing again can work. Everything else needs a change first. */
const RETRYABLE = new Set([
  'OFFLINE', 'UNREACHABLE', 'CLIENT_TIMEOUT', 'AI_BUSY', 'AI_TIMEOUT', 'AI_UNAVAILABLE', 'AI_BAD_RESPONSE',
  'STORAGE_UNAVAILABLE', 'SERVICE_UNAVAILABLE', 'INTERNAL_ERROR', 'TOO_MANY_REQUESTS',
])

/** Faults worth reporting: only these show a reference number. Waiting fixes the rest. */
const OURS_TO_FIX = new Set(['INTERNAL_ERROR', 'SERVER_MISCONFIGURED'])

/** Where an error has an obvious next place to go, offer it. */
const LINKS = {
  NO_RELEVANT_DOCUMENTS: { to: '/app/documents', label: 'Add documents' },
  SESSION_EXPIRED: { to: '/signin', label: 'Sign in' },
}

export function fromResponse(status, body, cause) {
  return new ApiError({
    code: body?.code ?? (status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED'),
    message: typeof body?.detail === 'string' ? body.detail : '',
    status,
    fields: body?.fields,
    ref: body?.ref,
    cause,
  })
}

export function toApiError(err) {
  if (err instanceof ApiError) return err
  if (err?.response) return fromResponse(err.response.status, err.response.data, err)
  if (err?.code === 'ECONNABORTED' || err?.code === 'ETIMEDOUT') return new ApiError({ code: 'CLIENT_TIMEOUT', cause: err })
  if (!navigator.onLine) return new ApiError({ code: 'OFFLINE', cause: err })
  return new ApiError({ code: 'UNREACHABLE', cause: err })
}

/**
 * @param title what the person was trying to do, e.g. "Couldn’t score this job"
 * @returns { title, description, retryable, link, ref } for <ErrorNotice> or toast()
 */
export function describeError(err, title) {
  const error = toApiError(err)
  return {
    title,
    description: COPY[error.code] ?? (error.message || 'Something went wrong. Please try again.'),
    retryable: RETRYABLE.has(error.code),
    link: LINKS[error.code] ?? null,
    ref: OURS_TO_FIX.has(error.code) ? error.ref : null,
  }
}
