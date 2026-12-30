import axios from 'axios'
import { endSession, getSession, updateSession } from './session'
import { ApiError, fromResponse, toApiError } from './errors'

/*
 * Every call to the backend goes through this file.
 * Functions return the response body, or throw an ApiError (see errors.js).
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'
const QUICK = 30_000
const AI = 120_000 // scoring and letters can take over a minute

const api = axios.create({ baseURL: BASE_URL, timeout: QUICK })

/* ---------- Session ---------- */

// Several requests can fail at once when a session expires; they share one refresh.
let refreshing = null

function refreshSession() {
  const owner = getSession()?.user_id
  const sameUser = () => getSession()?.user_id === owner

  refreshing ??= axios
    .post(`${BASE_URL}/refresh`, { refresh_token: getSession()?.refresh_token }, { timeout: QUICK })
    .then(({ data }) => {
      if(!sameUser()) throw new ApiError({ code: 'SESSION_EXPIRED' })
      updateSession({ access_token: data.access_token, refresh_token: data.refresh_token })
      return data.access_token
    })
    .catch(err => {
      const error = toApiError(err)
      // Only a refused token ends the session. If the server is down, stay signed in.
      if (error.code === 'SESSION_EXPIRED' && sameUser()) endSession('expired')
      throw error
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

api.interceptors.request.use(async config => {
  const session = getSession()
  if (session?.demo && !config.public) {
    const { demoAdapter } = await import('../demo/adapter')
    config.adapter = demoAdapter
  } else if (session && !config.public) {
    config.headers.Authorization = `Bearer ${session.access_token}`
  }
  return config
})

api.interceptors.response.use(
  response => response.data,
  async err => {
    const error = toApiError(err)
    const config = err.config
    if (error.code === 'SESSION_EXPIRED' && config && !config.public && !config.retried && getSession()) {
      await refreshSession()
      return api({ ...config, retried: true })
    }
    throw error
  },
)

export const signUp = (email, password) => api.post('/signup', { email, password }, { public: true })
/** Always succeeds for a well-formed address: the server does not reveal whether the account exists. */
export const resendConfirmation = email => api.post('/resend-confirmation', { email }, { public: true })
export const signIn = (email, password) => api.post('/signin', { email, password }, { public: true })
export const signOut = (allDevices = false) => api.post('/signout', null, { params: { all_devices: allDevices } })

/* ---------- Scoring and letters ---------- */

export const scoreJob = (jobDescription, signal) =>
  api.post('/scorer', { job_description: jobDescription }, { timeout: AI, signal })

export const generateCoverLetter = (jobDescription, result, signal) =>
  api.post(
    '/cover_letter',
    {
      job_description: jobDescription,
      fit_category: result.fit_category,
      matching_points: result.matching_points,
      soft_skills: result.soft_skills,
      gaps: result.gaps,
      reasoning: result.reasoning,
      // The scorer returns chunks as objects; the letter endpoint expects one text block.
      profile_chunks: result.profile_chunks.map(chunk => chunk.document).join('\n\n'),
    },
    { timeout: AI, signal },
  )

/* ---------- Preferences ---------- */

export const getPreferences = () => api.get('/get_preferences').then(data => data?.preferences ?? '')
export const savePreferences = preferences => api.post('/upsert_preferences', { preferences })

/* ---------- Documents ---------- */

const toDocument = row => ({ id: row.id, name: row.file_name, status: row.status, addedAt: row.created_at })

const asForm = file => {
  const form = new FormData()
  form.append('file', file)
  return form
}
// No Content-Type header: the browser has to add the multipart boundary itself.
/** @returns {Promise<{id: string, name: string, status: 'processing' | 'ready' | 'failed', addedAt: string}[]>} */
export const listDocuments = () => api.get('/get_documents').then(rows => rows.map(toDocument))
export const ingestDocument = file =>
  api.post('/ingest_document', asForm(file), { timeout: AI }).then(({ document }) => toDocument(document))
export const deleteDocument = id => api.delete(`/documents/${id}`)

/* ---------- Chat ---------- */

async function openStream(body, signal, retried = false) {
  const session = getSession()
  let response
  try {
    response = await fetch(`${BASE_URL}/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw toApiError(err)
  }
  if (response.ok) return response

  const error = fromResponse(response.status, await response.json().catch(() => null))
  if (error.code === 'SESSION_EXPIRED' && !retried && getSession()) {
    await refreshSession()
    return openStream(body, signal, true)
  }
  throw error
}

/**
 * Streams an answer. Calls onDelta(text) for each piece and resolves when the
 * answer is complete; throws an ApiError if it fails, also halfway through.
 * Aborting `signal` rejects with an AbortError.
 */
export async function streamChat({ message, history, onDelta, signal }) {
  if (getSession()?.demo) {
    const { demoChat } = await import('../demo/chat')
    return demoChat({ message, onDelta, signal })
  }

  const response = await openStream({ message, history }, signal)
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    let chunk
    try {
      chunk = await reader.read()
    } catch (err) {
      if (err.name === 'AbortError') throw err
      throw toApiError(err) // connection dropped mid-answer
    }
    if (chunk.done) break

    buffer += decoder.decode(chunk.value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop()

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const data = line.slice(6)
      if (data === '[DONE]') return
      const event = JSON.parse(data)
      if (event.error) throw new ApiError({ code: event.code ?? 'INTERNAL_ERROR', message: event.error })
      if (event.delta) onDelta(event.delta)
    }
  }
  // The stream ended without [DONE]: the server stopped before finishing.
  throw new ApiError({ code: 'AI_BAD_RESPONSE' })
}
